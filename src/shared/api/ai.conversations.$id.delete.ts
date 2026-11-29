import type { DoRequestRecipe } from '@/shared/libs/api-client/rules/types';

import { apiDoPost } from '../libs/api-client';

import type { DTOs } from '.';

// =============================================================================
//   Recipe
// =============================================================================

export interface RecipeParams {
  conversationId: string;
}

export function recipe(params: RecipeParams): DoRequestRecipe {
  const { conversationId } = params;

  return {
    method: 'DELETE',
    url: `/v1/ai/conversations/${encodeURIComponent(conversationId)}`,
  };
}

// =============================================================================
//   Method
// =============================================================================

/**
 * Deletes one of your conversations with its messages and cancels its
 * pending actions. 404 when it is gone or not yours; 409 while a turn runs.
 */
export function doDelete(params: RecipeParams) {
  return apiDoPost<DTOs.AiConversationDeletedV1>({ ...recipe(params) });
}
