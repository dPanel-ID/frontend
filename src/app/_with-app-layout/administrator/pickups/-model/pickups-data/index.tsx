import { useSyncExternalStore } from 'react';

import { ApiAdmin } from '@/shared/api';
import { useAdapter } from '@/shared/libs/api-client';
import buildSelector from '@/shared/libs/react-factories/buildSelector';

/** How often the report reloads while the tab is visible (one sweep). */
export const PICKUPS_REFRESH_INTERVAL_MS = 30_000;

export const [AdminPickupsDataModelProvider, useAdminPickupsDataModel] =
  buildSelector('AdminPickupsDataModel')(() => {
    const visible = useSyncExternalStore(
      subscribeVisibility,
      () => document.visibilityState === 'visible',
      () => true,
    );

    const [response, refresh] = ApiAdmin.Pickup.Find.useGet({
      since: '24h',
      limit: 200,
      options: {
        refreshIntervalMs: visible ? PICKUPS_REFRESH_INTERVAL_MS : 0,
      },
    });

    return {
      report: useAdapter(response, (raw) => ({
        budgetSeconds: raw.budget_seconds ?? 180,
        longStepSeconds: raw.long_step_seconds ?? 900,
        presenceReady: raw.presence_ready ?? false,
        stats: raw.stats ?? [],
        items: raw.items ?? [],
        freeWorkers: raw.free_workers ?? [],
      })),
      refresh,
    };
  });

function subscribeVisibility(onChange: () => void) {
  document.addEventListener('visibilitychange', onChange);
  return () => document.removeEventListener('visibilitychange', onChange);
}
