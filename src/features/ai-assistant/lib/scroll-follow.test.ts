import { describe, expect, it } from 'vitest';

import type { ChatEntry } from '../rules/types';

import {
  STICK_THRESHOLD_PX,
  classifyEntriesChange,
  distanceFromBottom,
  shouldStickToBottom,
} from './scroll-follow';
import type { ScrollReason } from './scroll-follow';

const entry = (overrides: Partial<ChatEntry> = {}): ChatEntry => ({
  id: 'assistant-1',
  role: 'assistant',
  content: 'Ready',
  tools: [],
  status: 'done',
  ...overrides,
});

describe('distanceFromBottom', () => {
  it('measures the gap below the viewport and never goes negative', () => {
    expect(
      distanceFromBottom({
        scrollHeight: 1000,
        scrollTop: 200,
        clientHeight: 400,
      }),
    ).toBe(400);
    expect(
      distanceFromBottom({
        scrollHeight: 300,
        scrollTop: 0,
        clientHeight: 400,
      }),
    ).toBe(0);
  });
});

describe('shouldStickToBottom', () => {
  it.each<[ScrollReason, number, boolean]>([
    ['open', 5000, true],
    ['send', 5000, true],
    ['reset', 5000, true],
    ['jump', 5000, true],
    ['new-content', 0, true],
    ['new-content', STICK_THRESHOLD_PX, true],
    ['new-content', STICK_THRESHOLD_PX + 1, false],
    ['action', 0, false],
    ['action', 5000, false],
    ['update', 0, false],
    ['update', 5000, false],
  ])('%s at %ipx from the bottom follows: %s', (reason, distance, expected) => {
    expect(shouldStickToBottom(distance, reason)).toBe(expected);
  });
});

describe('classifyEntriesChange', () => {
  it('treats a new message as new content', () => {
    expect(
      classifyEntriesChange([entry()], [entry(), entry({ id: 'assistant-2' })]),
    ).toBe('new-content');
  });

  it('treats the last answer filling in as new content', () => {
    const pending = entry({ content: '', status: 'pending' });
    expect(classifyEntriesChange([pending], [entry()])).toBe('new-content');
  });

  it('treats an action card changing status as an update', () => {
    const before = entry({
      actions: [{ id: 'a1', tool: 't', summary: 's', status: 'pending' }],
    });
    const after = entry({
      actions: [{ id: 'a1', tool: 't', summary: 's', status: 'executed' }],
    });
    expect(classifyEntriesChange([before], [after])).toBe('update');
  });

  it('treats a refresh with the same messages as an update', () => {
    expect(classifyEntriesChange([entry()], [entry()])).toBe('update');
    expect(classifyEntriesChange([], [])).toBe('update');
  });
});
