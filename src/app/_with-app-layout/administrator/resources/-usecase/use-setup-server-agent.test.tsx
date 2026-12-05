// @vitest-environment jsdom

import {
  cleanup,
  renderHook,
} from '@testing-library/react/dist/@testing-library/react.pure.esm.js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import useSetupServerAgentUsecase from './use-setup-server-agent';

interface DialogPayload {
  title: string;
  content: string;
  variant: string;
  actions: Array<{
    label: string;
    isPrimary?: boolean;
    onClick?: () => Promise<void>;
  }>;
}

const dialogs: DialogPayload[] = [];
const toasts: Array<{ variant: string; title?: string; message: string }> = [];
const setup = vi.fn();

vi.mock('@/services/dialog', () => ({
  useDialog: () => [(payload: DialogPayload) => dialogs.push(payload)],
}));
vi.mock('@/services/toaster', () => ({
  useToaster: () => [(toast: (typeof toasts)[number]) => toasts.push(toast)],
}));
vi.mock('@/services/i18n', () => ({
  useDevetekTranslations:
    (namespace?: string) => (key: string, values?: Record<string, unknown>) =>
      `${namespace ? `${namespace}.` : ''}${key}${values ? JSON.stringify(values) : ''}`,
}));
vi.mock('@/shared/libs/api-client/lib/error', () => ({
  getApiErrorDetail: () => 'the agent of this server is offline',
}));
vi.mock('@/shared/api', () => ({
  ApiAdmin: {
    Server: {
      $Id: {
        Setup: { doPost: (params: unknown) => setup(params) },
      },
    },
  },
}));

const target = { id: '113', hostname: 'dpanel-prod' };

function confirm(dialog: DialogPayload) {
  const primary = dialog.actions.find((action) => action.isPrimary);
  return primary!.onClick!();
}

describe('useSetupServerAgentUsecase', () => {
  beforeEach(() => {
    dialogs.length = 0;
    toasts.length = 0;
    setup.mockReset();
  });
  afterEach(cleanup);

  it('asks first and explains the reinstall before calling the API', () => {
    const { result } = renderHook(() =>
      useSetupServerAgentUsecase({ onSuccess: vi.fn() }),
    );

    result.current[0](target);

    expect(setup).not.toHaveBeenCalled();
    expect(dialogs).toHaveLength(1);
    expect(dialogs[0]!.variant).toBe('warning');
    expect(dialogs[0]!.title).toContain('dialog.title');
    expect(dialogs[0]!.content).toContain('dialog.message');
    expect(dialogs[0]!.content).toContain('"id":"113"');
    expect(dialogs[0]!.actions.map((action) => action.label)).toEqual([
      'common.actions.cancel',
      'page.adminResources.setupAgent.dialog.confirm',
    ]);
  });

  it('starts the setup and shows the job ID on success', async () => {
    const onSuccess = vi.fn();
    setup.mockResolvedValue({ $status: 'success', execution_id: 'exec-9' });
    const { result } = renderHook(() =>
      useSetupServerAgentUsecase({ onSuccess }),
    );

    result.current[0](target);
    await confirm(dialogs[0]!);

    expect(setup).toHaveBeenCalledWith({ serverId: '113' });
    expect(toasts).toHaveLength(1);
    expect(toasts[0]!.variant).toBe('success');
    expect(toasts[0]!.message).toContain('toaster.job');
    expect(toasts[0]!.message).toContain('exec-9');
    expect(onSuccess).toHaveBeenCalledOnce();
  });

  it('still confirms the start when the API names no job', async () => {
    setup.mockResolvedValue({ $status: 'success' });
    const { result } = renderHook(() =>
      useSetupServerAgentUsecase({ onSuccess: vi.fn() }),
    );

    result.current[0](target);
    await confirm(dialogs[0]!);

    expect(toasts[0]!.variant).toBe('success');
    expect(toasts[0]!.message).toContain('toaster.noJob');
  });

  it('shows the API refusal and does not refresh on failure', async () => {
    const onSuccess = vi.fn();
    setup.mockResolvedValue({ $status: 'failed', error: new Error('x') });
    const { result } = renderHook(() =>
      useSetupServerAgentUsecase({ onSuccess }),
    );

    result.current[0](target);
    await confirm(dialogs[0]!);

    expect(toasts).toHaveLength(1);
    expect(toasts[0]!.variant).toBe('error');
    expect(toasts[0]!.title).toContain('toaster.error');
    expect(toasts[0]!.message).toBe('the agent of this server is offline');
    expect(onSuccess).not.toHaveBeenCalled();
  });
});
