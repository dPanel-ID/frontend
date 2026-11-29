import type { DTOs } from '@/shared/api';

import type {
  HistoryGroup,
  HistoryGroupKey,
  HistoryItem,
} from '../-rules/history';

function toTimestamp(value: string | undefined): number | null {
  if (!value) return null;
  const time = Date.parse(value);
  return Number.isNaN(time) ? null : time;
}

/**
 * Maps the conversations list to history items: drops entries without an
 * ID, tolerates missing titles and dates, newest first.
 */
export function toHistoryItems(
  conversations: DTOs.AiConversationV1[] | null | undefined,
): HistoryItem[] {
  return (conversations ?? [])
    .filter((conversation) => !!conversation.id)
    .map((conversation) => ({
      id: conversation.id ?? '',
      title: (conversation.title ?? '').trim(),
      updatedAt:
        toTimestamp(conversation.updated_at) ??
        toTimestamp(conversation.created_at),
    }))
    .sort((a, b) => (b.updatedAt ?? -Infinity) - (a.updatedAt ?? -Infinity));
}

/** Keeps the conversations whose title contains the query, ignoring case. */
export function filterHistory(
  items: HistoryItem[],
  query: string,
): HistoryItem[] {
  const needle = query.trim().toLocaleLowerCase();
  if (!needle) return items;
  return items.filter((item) =>
    item.title.toLocaleLowerCase().includes(needle),
  );
}

function startOfDay(date: Date): number {
  return new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
  ).getTime();
}

const GROUP_ORDER: HistoryGroupKey[] = ['today', 'yesterday', 'earlier'];

/**
 * Groups conversations by the reader's local calendar day: today,
 * yesterday, and everything before (or undated). Empty groups are left out.
 */
export function groupHistory(
  items: HistoryItem[],
  now: Date = new Date(),
): HistoryGroup[] {
  const today = startOfDay(now);
  const yesterdayDate = new Date(now);
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterday = startOfDay(yesterdayDate);

  const buckets: Record<HistoryGroupKey, HistoryItem[]> = {
    today: [],
    yesterday: [],
    earlier: [],
  };
  for (const item of items) {
    if (item.updatedAt !== null && item.updatedAt >= today) {
      buckets.today.push(item);
    } else if (item.updatedAt !== null && item.updatedAt >= yesterday) {
      buckets.yesterday.push(item);
    } else {
      buckets.earlier.push(item);
    }
  }

  return GROUP_ORDER.filter((key) => buckets[key].length > 0).map((key) => ({
    key,
    items: buckets[key],
  }));
}
