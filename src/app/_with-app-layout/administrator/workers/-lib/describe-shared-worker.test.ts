import { describe, expect, it } from 'vitest';

import {
  anyRemovalRunning,
  personName,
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
      install: {
        action: 'install_on_server',
        by_user: {
          id: '7897268911411869309',
          fullname: 'Prakasa',
          username: 'prakasa',
        },
      },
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
    expect(row.install.byName).toBe('Prakasa');
    expect(row.install.byKnown).toBe(true);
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

describe('personName', () => {
  it('shows a display name, never an ID or an email', () => {
    expect(personName({ fullname: 'Prakasa', username: 'prakasa' })).toBe(
      'Prakasa',
    );
    expect(personName({ fullname: ' ', username: 'prakasa' })).toBe('prakasa');
    expect(
      personName({ fullname: 'a@b.example', username: 'c@d.example' }),
    ).toBe('');
    expect(personName({})).toBe('');
    expect(personName(null)).toBe('');
  });

  it('marks an issuer whose name is unknown', () => {
    const row = toSharedWorkerRow({
      executor_id: 'w',
      install: { by_user: {} },
    });
    expect(row.install).toMatchObject({ byKnown: true, byName: '' });
    const none = toSharedWorkerRow({ executor_id: 'w', install: {} });
    expect(none.install.byKnown).toBe(false);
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
