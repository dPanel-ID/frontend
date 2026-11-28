import { describe, expect, it } from 'vitest';

import {
  countPickupFlags,
  formatWait,
  pickupFlags,
  toPickupPoolRows,
} from './describe-pickup';

describe('formatWait', () => {
  it('reads like the CLI', () => {
    expect(formatWait(4000)).toBe('4s');
    expect(formatWait(192000)).toBe('3m12s');
    expect(formatWait(3_900_000)).toBe('1h05m');
    expect(formatWait(undefined)).toBe('-');
  });
});

describe('pickupFlags', () => {
  it('keeps both the pickup class and the stall, and unknown classes', () => {
    expect(
      pickupFlags({
        pickup: { class: 'abnormal', stall: 'stalled_after_claim' },
      }),
    ).toEqual(['abnormal', 'stalled_after_claim']);
    expect(pickupFlags({ pickup: { class: 'something_new' } })).toEqual([
      'unknown',
    ]);
    expect(pickupFlags({})).toEqual([]);
    expect(
      countPickupFlags([
        { pickup: { class: 'abnormal' } },
        { pickup: { class: 'no_free_worker' } },
        { pickup: { stall: 'long_step' } },
      ]),
    ).toMatchObject({ abnormal: 1, no_free_worker: 1, long_step: 1 });
  });
});

describe('toPickupPoolRows', () => {
  it('puts the hour and the day of a pool side by side', () => {
    const rows = toPickupPoolRows([
      { pool: 'shared', window: '1h', count: 2 },
      { pool: 'shared', window: '24h', count: 9 },
      { pool: 'private', window: '24h', count: 1 },
    ]);
    expect(rows.map((row) => row.pool)).toEqual(['private', 'shared']);
    expect(rows[1]?.hour?.count).toBe(2);
    expect(rows[1]?.day?.count).toBe(9);
  });
});
