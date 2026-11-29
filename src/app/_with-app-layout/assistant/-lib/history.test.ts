import { describe, expect, it } from 'vitest';

import type { HistoryItem } from '../-rules/history';

import { filterHistory, groupHistory, toHistoryItems } from './history';

// Local time, so the day boundaries match the reader's calendar.
const NOW = new Date(2026, 10, 29, 9, 30);
const at = (day: number, hour: number) =>
  new Date(2026, 10, day, hour, 0).getTime();

const item = (
  id: string,
  title: string,
  updatedAt: number | null,
): HistoryItem => ({ id, title, updatedAt });

describe('toHistoryItems', () => {
  it('keeps production-shaped rows and orders them newest first', () => {
    const items = toHistoryItems([
      { id: 'aic_old', title: ' servers ', updated_at: '2026-11-01T10:00:00Z' },
      { id: '', title: 'no id' },
      { title: 'missing id' },
      { id: 'aic_new', updated_at: '2026-11-29T08:00:00Z' },
      {
        id: 'aic_created',
        title: 'only created',
        created_at: '2026-11-20T08:00:00Z',
      },
      { id: 'aic_bad', title: 'bad date', updated_at: 'not a date' },
    ]);

    expect(items.map((entry) => entry.id)).toEqual([
      'aic_new',
      'aic_created',
      'aic_old',
      'aic_bad',
    ]);
    expect(items[0]?.title).toBe('');
    expect(items[2]?.title).toBe('servers');
    expect(items[1]?.updatedAt).toBe(Date.parse('2026-11-20T08:00:00Z'));
    expect(items[3]?.updatedAt).toBeNull();
  });

  it('tolerates a null or missing list', () => {
    expect(toHistoryItems(null)).toEqual([]);
    expect(toHistoryItems(undefined)).toEqual([]);
  });
});

describe('filterHistory', () => {
  const items = [
    item('a', 'Which servers are stopped?', 1),
    item('b', 'List my DOMAINS', 2),
    item('c', '', 3),
  ];

  it('returns everything for an empty or blank query', () => {
    expect(filterHistory(items, '')).toBe(items);
    expect(filterHistory(items, '   ')).toBe(items);
  });

  it('matches part of the title, ignoring case and surrounding spaces', () => {
    expect(filterHistory(items, '  domains ').map((entry) => entry.id)).toEqual(
      ['b'],
    );
    expect(filterHistory(items, 'SERVER').map((entry) => entry.id)).toEqual([
      'a',
    ]);
  });

  it('finds nothing when no title matches', () => {
    expect(filterHistory(items, 'kubernetes')).toEqual([]);
  });
});

describe('groupHistory', () => {
  it('splits by local day into today, yesterday and earlier', () => {
    const groups = groupHistory(
      [
        item('today-late', 'a', at(29, 9)),
        item('today-midnight', 'b', new Date(2026, 10, 29, 0, 0).getTime()),
        item('yesterday', 'c', at(28, 23)),
        item('yesterday-start', 'd', new Date(2026, 10, 28, 0, 0).getTime()),
        item('earlier', 'e', at(27, 23)),
        item('undated', 'f', null),
      ],
      NOW,
    );

    expect(
      groups.map((group) => [group.key, group.items.map((entry) => entry.id)]),
    ).toEqual([
      ['today', ['today-late', 'today-midnight']],
      ['yesterday', ['yesterday', 'yesterday-start']],
      ['earlier', ['earlier', 'undated']],
    ]);
  });

  it('leaves out empty groups', () => {
    const groups = groupHistory([item('old', 'x', at(1, 10))], NOW);
    expect(groups.map((group) => group.key)).toEqual(['earlier']);
  });

  it('handles the first day of a month', () => {
    const firstOfDecember = new Date(2026, 11, 1, 8, 0);
    const groups = groupHistory(
      [item('nov-30', 'x', at(30, 22))],
      firstOfDecember,
    );
    expect(groups.map((group) => group.key)).toEqual(['yesterday']);
  });

  it('is empty for no conversations', () => {
    expect(groupHistory([], NOW)).toEqual([]);
  });
});
