import { workspaceHeaders } from '@/shared/libs/api-client/config';
import type { GetRequestRecipe } from '@/shared/libs/api-client/rules/types';

// =============================================================================
//   Recipe
// =============================================================================

export interface RecipeParams {
  workspaceId: string;
  id: string;
}

/** How far a VM worker's latest install command got. */
export function recipe(params: RecipeParams): GetRequestRecipe {
  const { id, workspaceId } = params;

  return {
    url: `/v1/workers/${encodeURIComponent(id)}/install-status`,
    headers: workspaceHeaders(workspaceId),
  };
}
