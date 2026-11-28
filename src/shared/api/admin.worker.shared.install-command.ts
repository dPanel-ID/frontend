import type { DoRequestRecipe } from '@/shared/libs/api-client/rules/types';

import { apiDoPost } from '../libs/api-client';

import type { DTOs } from '.';

// =============================================================================
//   Recipe
// =============================================================================

export interface RecipeParams {
  /** The shared worker's executor ID, for example worker-01. */
  executorId: string;
}

export function recipe(params: RecipeParams): DoRequestRecipe {
  return {
    method: 'POST',
    url: '/v2/admin/workers/shared/install-command',
    data: { executor_id: params.executorId },
  };
}

// =============================================================================
//   Method
// =============================================================================

/**
 * A one-line install command for one of dPanel's shared workers. Requires
 * dpanel-admin; the command hands the machine the platform executor token.
 */
export function doPost(params: RecipeParams) {
  return apiDoPost<DTOs.WorkerInstallCommandV1>({
    ...recipe(params),
  });
}
