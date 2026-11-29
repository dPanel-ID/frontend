import type { ChatAction, ChatEntry } from '../rules/types';

/**
 * Every action in the conversation that still waits for the user's
 * decision, in the order it was proposed, so the newest comes last.
 */
export function pendingActions(entries: readonly ChatEntry[]): ChatAction[] {
  return entries.flatMap((entry) =>
    (entry.actions ?? []).filter((action) => action.status === 'pending'),
  );
}
