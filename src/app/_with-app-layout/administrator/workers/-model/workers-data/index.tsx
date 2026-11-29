import { useState, useSyncExternalStore } from 'react';

import { ApiAdmin } from '@/shared/api';
import { useAdapter } from '@/shared/libs/api-client';
import buildSelector from '@/shared/libs/react-factories/buildSelector';

import {
  anyRemovalRunning,
  toSharedWorkerRows,
} from '../../-lib/describe-shared-worker';

/** How often the list reloads while the tab is visible. */
export const WORKERS_REFRESH_INTERVAL_MS = 30_000;
/** How often it reloads while a removal runs, to show its outcome. */
export const WORKERS_REMOVAL_INTERVAL_MS = 5_000;

export const [AdminWorkersDataModelProvider, useAdminWorkersDataModel] =
  buildSelector('AdminWorkersDataModel')(() => {
    const visible = useSyncExternalStore(
      subscribeVisibility,
      () => document.visibilityState === 'visible',
      () => true,
    );

    // Faster while a removal runs, so its outcome shows soon.
    const [removing, setRemoving] = useState(false);
    const [response, refresh] = ApiAdmin.SharedWorker.Find.useGet({
      options: {
        refreshIntervalMs: !visible
          ? 0
          : removing
            ? WORKERS_REMOVAL_INTERVAL_MS
            : WORKERS_REFRESH_INTERVAL_MS,
      },
    });
    const pool = useAdapter(response, (raw) => {
      const rows = toSharedWorkerRows(raw.workers);
      return {
        rows,
        servers: raw.servers ?? [],
        presenceReady: raw.presence_ready ?? false,
        connected: raw.connected ?? 0,
        checkedAt: raw.checked_at ?? null,
        truncated: raw.truncated ?? false,
        removing: anyRemovalRunning(rows),
      };
    });
    // Adjusted while rendering (no effect), so the next render polls at
    // the matching interval.
    const running = pool.$status === 'success' && pool.removing;
    if (running !== removing) setRemoving(running);

    return { pool, refresh };
  });

function subscribeVisibility(onChange: () => void) {
  document.addEventListener('visibilitychange', onChange);
  return () => document.removeEventListener('visibilitychange', onChange);
}
