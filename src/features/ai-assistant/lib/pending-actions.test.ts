import { describe, expect, it } from 'vitest';

import type { ChatAction, ChatEntry } from '../rules/types';

import { pendingActions } from './pending-actions';

const action = (id: string, status: ChatAction['status']): ChatAction => ({
  id,
  tool: 'servers.forget',
  summary: `Remove server ${id}`,
  status,
});

const answer = (id: string, actions?: ChatAction[]): ChatEntry => ({
  id,
  role: 'assistant',
  content: 'Proposed changes',
  tools: [],
  status: 'done',
  actions,
});

describe('pendingActions', () => {
  it('collects only waiting actions, oldest first', () => {
    const entries = [
      answer('a1', [action('1', 'executed'), action('2', 'pending')]),
      { ...answer('u1'), role: 'user' as const },
      answer('a2', [action('3', 'pending'), action('4', 'deciding')]),
      answer('a3'),
    ];
    expect(pendingActions(entries).map((item) => item.id)).toEqual(['2', '3']);
  });

  it('returns nothing when no action waits', () => {
    expect(pendingActions([])).toEqual([]);
    expect(pendingActions([answer('a1', [action('1', 'rejected')])])).toEqual(
      [],
    );
  });
});
