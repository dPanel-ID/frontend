import { z } from 'zod';

import { CONVERSATION_ID_PATTERN } from '@/features/ai-assistant';

/**
 * `?c=` deep-links the open conversation, so a refresh or the back button
 * keeps it. Anything that is not a conversation ID opens a new chat.
 */
export const schemaQueryString = z.object({
  c: z.string().regex(CONVERSATION_ID_PATTERN).optional().catch(undefined),
});

export type QueryString = z.output<typeof schemaQueryString>;
