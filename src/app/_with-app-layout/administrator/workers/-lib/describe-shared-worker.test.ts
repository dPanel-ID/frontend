import { describe, expect, it } from 'vitest';

import {
  anyRemovalRunning,
  summarizeSharedWorkers,
  toSharedWorkerRow,
  toSharedWorkerRows,
  uncheckedServers,
} from './describe-shared-worker';

describe('toSharedWorkerRow', () => {
  it('describes a connected worker on its server', () => {
    const row = toSharedWorkerRow({
      executor_id: 'worker-01',
      source: 'server',
      server: { id: '264', hostname: 'dpanel-frontend' },
      connected: true,
      unit: { active: 'active', sub_state: 'running' },
      executor_version: 'v0.1.40',
      free_slots: 1,
      running_jobs: 2,
      jobs_last_hour: { claimed: 5, finished: 3 },
      install: { action: 'install_on_server', by: '42' },
      actions: { restart: true, upgrade: true, remove: true },
    });
    expect(row).toMatchObject({
      key: 'worker-01@264',
      serverHostname: 'dpanel-frontend',
      status: 'connected',
      unitActive: 'active',
      runningJobs: 2,
      freeSlots: 1,
      claimedLastHour: 5,
      finishedLastHour: 3,
      canRestart: true,
      canUpgrade: true,
      canRemove: true,
      refusal: null,
      removeRefusal: null,
    });
    expect(row.install.action).toBe('install_on_server');
  });

  it('keeps the reasons an action is refused', () => {
    const row = toSharedWorkerRow({
      executor_id: 'worker-03',
      source: 'server',
      server: { id: '251' },
      connected: true,
      actions: {
        restart: true,
        upgrade: true,
        remove_refusal: 'last_connected',
      },
    });
    expect(row.canRemove).toBe(false);
    expect(row.removeRefusal).toBe('last_connected');
    expect(row.serverHostname).toBe('251');
  });

  it('lists a worker only seen claiming, with an unknown refusal read safely', () => {
    const row = toSharedWorkerRow({
      executor_id: 'worker-09',
      source: 'something-new',
      actions: { refusal: 'brand_new_reason' },
    });
    expect(row.source).toBe('seen');
    expect(row.status).toBe('offline');
    expect(row.refusal).toBe('unknown');
    expect(row.canRestart).toBe(false);
  });

  it('shows a failed unit', () => {
    expect(
      toSharedWorkerRow({ executor_id: 'w', unit: { active: 'failed' } })
        .status,
    ).toBe('unitFailed');
  });

  it('offers nothing while a removal runs', () => {
    const row = toSharedWorkerRow({
      executor_id: 'worker-04',
      connected: true,
      removal: { state: 'started' },
      actions: { restart: true, upgrade: true, remove: true },
    });
    expect(row.status).toBe('removing');
    expect(row.canRestart || row.canUpgrade || row.canRemove).toBe(false);
    expect(row.removeRefusal).toBe('removing');
    expect(anyRemovalRunning([row])).toBe(true);
  });

  it('shows a finished removal', () => {
    const row = toSharedWorkerRow({
      executor_id: 'worker-04',
      removal: { state: 'removed' },
    });
    expect(row.status).toBe('removed');
    expect(row.removal?.active).toBe(false);
  });
});

describe('summaries', () => {
  it('adds the last hour and finds unchecked servers', () => {
    const rows = toSharedWorkerRows([
      { executor_id: 'a', jobs_last_hour: { claimed: 2 } },
      { executor_id: 'b', jobs_last_hour: { claimed: 3 } },
    ]);
    expect(summarizeSharedWorkers(rows).claimedLastHour).toBe(5);
    expect(toSharedWorkerRows(null)).toEqual([]);
    expect(
      uncheckedServers([
        { id: '1', checked: true },
        { id: '2', checked: false, problem: 'agent_offline' },
      ]).map((server) => server.id),
    ).toEqual(['2']);
  });
});
