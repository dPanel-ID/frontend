// @vitest-environment jsdom

import type { ReactNode } from 'react';

import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react/dist/@testing-library/react.pure.esm.js';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { toSharedWorkerRows } from '../../-lib/describe-shared-worker';

import { WorkerTable } from '.';

vi.mock('@tanstack/react-router', () => ({
  Link: (props: {
    children: ReactNode;
    to: string;
    params: { id: string };
    className?: string;
  }) => (
    <a
      href={props.to.replace('$id', props.params.id)}
      className={props.className}
    >
      {props.children}
    </a>
  ),
}));

vi.mock('@/services/i18n', () => ({
  useDevetekTranslations:
    (namespace?: string) => (key: string, values?: Record<string, unknown>) =>
      `${namespace ? `${namespace}.` : ''}${key}${values ? JSON.stringify(values) : ''}`,
  useDevetekLocale: () => 'en',
}));

vi.mock('@/shared/libs/browser/date', () => ({
  getDistanceFromNow: () => 'just now',
}));

// The data model and usecases are not used by WorkerTable itself.
vi.mock('../../-model/workers-data', () => ({
  useAdminWorkersDataModel: () => undefined,
}));
vi.mock('../UpgradeDialog', () => ({ default: () => null }));

// The menu as plain elements: always open, a disabled item ignores clicks.
vi.mock('@/shared/presentation/atoms/DropdownMenu', () => ({
  DropdownMenu: (props: { children: ReactNode }) => <div>{props.children}</div>,
  DropdownMenuTrigger: (props: { children: ReactNode }) => (
    <>{props.children}</>
  ),
  DropdownMenuContent: (props: { children: ReactNode }) => (
    <div role="menu">{props.children}</div>
  ),
  DropdownMenuSeparator: () => <hr />,
  DropdownMenuItem: (props: {
    children: ReactNode;
    disabled?: boolean;
    onClick?: () => void;
  }) => (
    <div
      role="menuitem"
      aria-disabled={props.disabled ? 'true' : undefined}
      onClick={props.disabled ? undefined : props.onClick}
    >
      {props.children}
    </div>
  ),
}));

const rows = toSharedWorkerRows([
  {
    executor_id: 'worker-01',
    source: 'server',
    server: { id: '264', hostname: 'dpanel-frontend' },
    connected: true,
    last_seen_at: '2026-11-29T10:00:00Z',
    unit: { active: 'active', sub_state: 'running' },
    executor_version: 'v0.1.40',
    free_slots: 1,
    running_jobs: 1,
    jobs_last_hour: { claimed: 4, finished: 3 },
    install: {
      action: 'install_on_server',
      code_issued_at: '2026-11-29T08:00:00Z',
      by_user: { id: '7897268911411869309', fullname: 'Prakasa' },
    },
    actions: { restart: true, upgrade: true, remove: true },
  },
  {
    executor_id: 'worker-03',
    source: 'server',
    server: { id: '251', hostname: 'dpanel-backend' },
    connected: true,
    unit: { active: 'active' },
    actions: { restart: true, upgrade: true, remove_refusal: 'last_connected' },
  },
  {
    executor_id: 'worker-09',
    source: 'seen',
    last_seen_at: '2026-11-29T09:00:00Z',
    actions: { refusal: 'no_server' },
  },
]);

const t = (key: string) => `page.adminWorkers.${key}`;

function menuOf(key: string) {
  return within(screen.getByTestId(`worker-${key}`)).getByRole('menu');
}

describe('the shared worker list', () => {
  afterEach(cleanup);

  it('shows every worker with its server, status, version, slots and jobs', () => {
    render(<WorkerTable rows={rows} truncated={false} />);

    const one = screen.getByTestId('worker-worker-01@264');
    expect(within(one).getByText('worker-01')).toBeTruthy();
    expect(
      within(one)
        .getByRole('link', { name: 'dpanel-frontend' })
        .getAttribute('href'),
    ).toBe('/servers/264');
    expect(within(one).getByText(t('status.connected'))).toBeTruthy();
    expect(within(one).getByText('v0.1.40')).toBeTruthy();
    expect(
      within(one).getByText(`${t('list.slotsValue')}{"running":1,"free":1}`),
    ).toBeTruthy();
    expect(
      within(one).getByText(`${t('list.jobsValue')}{"claimed":4,"finished":3}`),
    ).toBeTruthy();

    // The issuer is named, never shown by ID.
    expect(one.textContent).toContain(`${t('list.by')}{"name":"Prakasa"}`);
    expect(one.textContent).not.toContain('7897268911411869309');

    // A worker only seen claiming is listed, with no server.
    const legacy = screen.getByTestId('worker-worker-09@');
    expect(within(legacy).getByText(t('list.sources.seen'))).toBeTruthy();
    expect(within(legacy).getByText(t('list.noServer'))).toBeTruthy();
  });

  it('shows the empty state and the truncation note', () => {
    const { rerender } = render(<WorkerTable rows={[]} truncated={false} />);
    expect(screen.getByText(t('list.empty'))).toBeTruthy();
    rerender(<WorkerTable rows={rows} truncated />);
    expect(screen.getByText(`${t('list.truncated')}{"count":3}`)).toBeTruthy();
  });

  it('starts an action from the menu, and explains a refused one', () => {
    const onRemove = vi.fn();
    const onRestart = vi.fn();
    render(
      <WorkerTable
        rows={rows}
        truncated={false}
        onRemove={onRemove}
        onRestart={onRestart}
      />,
    );

    let menu = menuOf('worker-01@264');
    fireEvent.click(within(menu).getByText(t('actions.remove')));
    expect(onRemove).toHaveBeenCalledWith(
      expect.objectContaining({ executorId: 'worker-01', serverId: '264' }),
    );

    menu = menuOf('worker-03@251');
    expect(within(menu).getByText(t('refusals.last_connected'))).toBeTruthy();
    const remove = within(menu)
      .getByText(t('actions.remove'))
      .closest('[role="menuitem"]');
    expect(remove?.getAttribute('aria-disabled')).toBe('true');
    fireEvent.click(within(menu).getByText(t('actions.restart')));
    expect(onRestart).toHaveBeenCalledWith(
      expect.objectContaining({ executorId: 'worker-03' }),
    );
    expect(onRemove).toHaveBeenCalledTimes(1);
  });
});
