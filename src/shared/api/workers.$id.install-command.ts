import { workspaceHeaders } from '@/shared/libs/api-client/config';
import type { DoRequestRecipe } from '@/shared/libs/api-client/rules/types';

import { apiDoPost } from '../libs/api-client';

import type { DTOs } from '.';

// =============================================================================
//   Recipe
// =============================================================================

export interface RecipeParams {
  workspaceId: string;
  id: string;
}

export function recipe(params: RecipeParams): DoRequestRecipe {
  const { id, workspaceId } = params;

  return {
    method: 'POST',
    url: `/v1/workers/${encodeURIComponent(id)}/install-command`,
    headers: workspaceHeaders(workspaceId),
  };
}

// =============================================================================
//   Method
// =============================================================================

/**
 * A new one-line install command for a VM worker. When it runs, the worker
 * gets a new token and any earlier one stops working.
 */
export function doPost(params: RecipeParams) {
  return apiDoPost<DTOs.WorkerInstallCommandV1>({
    ...recipe(params),
  });
}
