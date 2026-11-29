// @vitest-environment jsdom

import {
  cleanup,
  renderHook,
} from '@testing-library/react/dist/@testing-library/react.pure.esm.js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toSharedWorkerRow } from '../-lib/describe-shared-worker';

import useRemoveWorkerUsecase from './use-remove-worker';
import useRestartWorkerUsecase from './use-restart-worker';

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
const remove = vi.fn();
const restart = vi.fn();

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
  getApiErrorDetail: () => 'this is the last connected shared worker',
}));
vi.mock('@/shared/api', () => ({
  ApiAdmin: {
    SharedWorker: {
      $Id: {
        Remove: { doPost: (params: unknown) => remove(params) },
        Restart: { doPost: (params: unknown) => restart(params) },
      },
    },
  },
}));

const row = toSharedWorkerRow({
  executor_id: 'worker-03',
  server: { id: '251', hostname: 'dpanel-backend' },
  source: 'server',
  actions: { restart: true, upgrade: true, remove: true },
});

function confirm(dialog: DialogPayload) {
  const primary = dialog.actions.find((action) => action.isPrimary);
  return primary!.onClick!();
}

describe('shared worker action confirmations', () => {
  beforeEach(() => {
    dialogs.length = 0;
    toasts.length = 0;
    remove.mockReset();
    restart.mockReset();
  });
  afterEach(cleanup);

  it('asks before removing and warns that a running job stops', async () => {
    const onSuccess = vi.fn();
    remove.mockResolvedValue({ $status: 'success', state: 'sent' });
    const { result } = renderHook(() => useRemoveWorkerUsecase({ onSuccess }));

    result.current[0](row);
    expect(remove).not.toHaveBeenCalled();
    expect(dialogs).toHaveLength(1);
    expect(dialogs[0]!.variant).toBe('error');
    expect(dialogs[0]!.content).toContain(
      'page.adminWorkers.removeDialog.message',
    );
    expect(dialogs[0]!.content).toContain('"server":"dpanel-backend"');

    await confirm(dialogs[0]!);
    expect(remove).toHaveBeenCalledWith({
      executorId: 'worker-03',
      serverId: '251',
    });
    expect(onSuccess).toHaveBeenCalled();
    expect(toasts[0]!.variant).toBe('success');
  });

  it('shows the API refusal of the last worker and refreshes nothing', async () => {
    const onSuccess = vi.fn();
    remove.mockResolvedValue({ $status: 'failed', error: {} });
    const { result } = renderHook(() => useRemoveWorkerUsecase({ onSuccess }));

    result.current[0](row);
    await confirm(dialogs[0]!);
    expect(toasts[0]!).toMatchObject({
      variant: 'error',
      message: 'this is the last connected shared worker',
    });
    expect(onSuccess).not.toHaveBeenCalled();
  });

  it('asks before restarting', async () => {
    const onSuccess = vi.fn();
    restart.mockResolvedValue({ $status: 'success', state: 'active' });
    const { result } = renderHook(() => useRestartWorkerUsecase({ onSuccess }));

    result.current[0](row);
    expect(restart).not.toHaveBeenCalled();
    expect(dialogs[0]!.title).toContain(
      'page.adminWorkers.restartDialog.title',
    );
    dialogs[0]!.actions[0]!.onClick?.();
    expect(restart).not.toHaveBeenCalled();

    await confirm(dialogs[0]!);
    expect(restart).toHaveBeenCalledWith({
      executorId: 'worker-03',
      serverId: '251',
    });
    expect(onSuccess).toHaveBeenCalled();
  });
});
