import type { DoRequestRecipe } from '@/shared/libs/api-client/rules/types';

import { apiDoPost } from '../libs/api-client';

import type { DTOs } from '.';

// =============================================================================
//   Recipe
// =============================================================================

export interface RecipeParams {
  /** The shared worker's executor ID, for example worker-01. */
  executorId: string;
  /** The server it is installed on. */
  serverId: string;
}

export function recipe(params: RecipeParams): DoRequestRecipe {
  const { executorId, serverId } = params;

  return {
    method: 'POST',
    url: `/v2/admin/workers/shared/${encodeURIComponent(executorId)}/remove`,
    data: { server_id: serverId },
  };
}

// =============================================================================
//   Method
// =============================================================================

/**
 * Has the server's dPanel Agent remove the worker. The API refuses to remove
 * the last connected shared worker. Requires dpanel-admin.
 */
export function doPost(params: RecipeParams) {
  return apiDoPost<DTOs.AdminSharedWorkerActionV2>({
    ...recipe(params),
  });
}
