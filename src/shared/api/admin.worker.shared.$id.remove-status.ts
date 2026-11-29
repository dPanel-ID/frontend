import type { GetRequestRecipe } from '@/shared/libs/api-client/rules/types';

// =============================================================================
//   Recipe
// =============================================================================

export interface RecipeParams {
  executorId: string;
}

/** How far a shared worker's latest removal got. Requires dpanel-admin. */
export function recipe(params: RecipeParams): GetRequestRecipe {
  return {
    url: `/v2/admin/workers/shared/${encodeURIComponent(params.executorId)}/remove-status`,
  };
}
