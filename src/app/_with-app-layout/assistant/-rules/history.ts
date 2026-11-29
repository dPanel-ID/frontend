import { z } from 'zod';

/** One past conversation as the history list shows it. */
export const schemaHistoryItem = z.object({
  id: z.string(),
  /** The conversation's title (its first message); empty when it has none. */
  title: z.string(),
  /** Last activity in epoch milliseconds; null when the server sent none. */
  updatedAt: z.number().nullable(),
});

export type HistoryItem = z.output<typeof schemaHistoryItem>;

export const schemaHistoryGroupKey = z.enum(['today', 'yesterday', 'earlier']);

export type HistoryGroupKey = z.output<typeof schemaHistoryGroupKey>;

export interface HistoryGroup {
  key: HistoryGroupKey;
  items: HistoryItem[];
}
