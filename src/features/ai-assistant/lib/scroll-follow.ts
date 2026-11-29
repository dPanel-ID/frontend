import type { ChatEntry } from '../rules/types';

/** How close to the bottom (in px) still counts as "reading the latest". */
export const STICK_THRESHOLD_PX = 80;

/**
 * Why the conversation re-rendered.
 * - `open`: the panel opened (the chat mounted).
 * - `send`: the user sent a message.
 * - `reset`: the user started a new conversation.
 * - `jump`: the user asked to jump to the latest message.
 * - `action`: the user acted on something inside the chat (approve, reject).
 * - `new-content`: a new message arrived or the last one grew.
 * - `update`: anything else, such as a card's status changing.
 */
export type ScrollReason =
  'open' | 'send' | 'reset' | 'jump' | 'action' | 'new-content' | 'update';

/** The scroll metrics of an element, as the DOM reports them. */
export type ScrollMetrics = {
  scrollHeight: number;
  scrollTop: number;
  clientHeight: number;
};

/** Pixels between the bottom of the viewport and the end of the content. */
export function distanceFromBottom(metrics: ScrollMetrics): number {
  return Math.max(
    0,
    metrics.scrollHeight - metrics.scrollTop - metrics.clientHeight,
  );
}

/**
 * Decides whether the chat follows the newest message after an update.
 * Only the user's own navigation (open, send, reset, jump) always moves the
 * view; new content follows only a reader who was already at the bottom just
 * before it arrived. Acting on a card and any other update keep the view.
 */
export function shouldStickToBottom(
  prevDistanceFromBottom: number,
  reason: ScrollReason,
): boolean {
  switch (reason) {
    case 'open':
    case 'send':
    case 'reset':
    case 'jump':
      return true;
    case 'new-content':
      return prevDistanceFromBottom <= STICK_THRESHOLD_PX;
    case 'action':
    case 'update':
      return false;
  }
}

/**
 * Tells new content (a new message, or the last answer filling in) apart
 * from an in-place update such as an action card changing status.
 */
export function classifyEntriesChange(
  prev: readonly ChatEntry[],
  next: readonly ChatEntry[],
): 'new-content' | 'update' {
  if (next.length > prev.length) return 'new-content';
  const before = prev.at(-1);
  const after = next.at(-1);
  if (!after || !before) return 'update';
  if (before.id !== after.id) return 'new-content';
  if (before.content !== after.content || before.status !== after.status)
    return 'new-content';
  return 'update';
}
