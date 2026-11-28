import type {
  AdminPickupItemV2,
  AdminPickupStatsV2,
} from '@/shared/api/-dtos/admin';
import type { StatusTone } from '@/shared/presentation/molecules/StatusPill';

/** What broke the budget; "unknown" keeps a class the page does not know. */
export type PickupFlag =
  | 'abnormal'
  | 'no_free_worker'
  | 'server_busy'
  | 'stalled_after_claim'
  | 'long_step'
  | 'unknown';

const FLAGS: PickupFlag[] = [
  'abnormal',
  'no_free_worker',
  'server_busy',
  'stalled_after_claim',
  'long_step',
];

export const PICKUP_FLAG_TONES: Record<PickupFlag, StatusTone> = {
  abnormal: 'danger',
  stalled_after_claim: 'danger',
  long_step: 'warning',
  server_busy: 'info',
  no_free_worker: 'warning',
  unknown: 'neutral',
};

/** A wait the way people read it: 4s, 3m12s, 1h05m. */
export function formatWait(ms: number | undefined): string {
  if (ms === undefined || !Number.isFinite(ms)) return '-';
  const seconds = Math.max(0, Math.round(ms / 1000));
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) {
    return `${minutes}m${String(seconds % 60).padStart(2, '0')}s`;
  }
  return `${Math.floor(minutes / 60)}h${String(minutes % 60).padStart(2, '0')}m`;
}

function toFlag(value: string | undefined): PickupFlag | undefined {
  if (!value) return undefined;
  return (FLAGS as string[]).includes(value)
    ? (value as PickupFlag)
    : 'unknown';
}

/** The flags of one job: its pickup class and its stall, either may be absent. */
export function pickupFlags(item: AdminPickupItemV2): PickupFlag[] {
  return [toFlag(item.pickup?.class), toFlag(item.pickup?.stall)].filter(
    (flag): flag is PickupFlag => flag !== undefined,
  );
}

/** Counts of each flag across the list. */
export function countPickupFlags(items: AdminPickupItemV2[]) {
  const counts: Record<PickupFlag, number> = {
    abnormal: 0,
    no_free_worker: 0,
    server_busy: 0,
    stalled_after_claim: 0,
    long_step: 0,
    unknown: 0,
  };
  for (const item of items) {
    for (const flag of pickupFlags(item)) counts[flag] += 1;
  }
  return counts;
}

export interface PickupPoolRow {
  pool: string;
  hour?: AdminPickupStatsV2;
  day?: AdminPickupStatsV2;
}

/** One row per pool with its last hour and last day side by side. */
export function toPickupPoolRows(stats: AdminPickupStatsV2[]): PickupPoolRow[] {
  const rows = new Map<string, PickupPoolRow>();
  for (const stat of stats) {
    const pool = stat.pool || 'unknown';
    const row = rows.get(pool) ?? { pool };
    if (stat.window === '1h') row.hour = stat;
    if (stat.window === '24h') row.day = stat;
    rows.set(pool, row);
  }
  return [...rows.values()].sort((a, b) => a.pool.localeCompare(b.pool));
}
