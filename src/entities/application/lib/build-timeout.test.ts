import { describe, expect, it } from 'vitest';

import { formatBuildTimeout } from './build-timeout';

describe('formatBuildTimeout', () => {
  it.each([
    ['15m', '15 min'],
    ['60m', '1 h'],
    ['90m', '1 h 30 min'],
    ['2h', '2 h'],
    ['1h30m', '1 h 30 min'],
    ['45s', '45s'],
  ])('%s reads as %s', (value, want) => {
    expect(formatBuildTimeout(value)).toBe(want);
  });
});
