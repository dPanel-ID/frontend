import type { DoRequestRecipe } from '@/shared/libs/api-client/rules/types';

import { apiDoPost } from '../libs/api-client';

import type { DTOs } from '.';

// =============================================================================
//   Recipe
// =============================================================================

export interface RecipeParams {
  /** The shared worker's executor ID, for example worker-01. */
  executorId: string;
  /** A server of the selected workspace whose dPanel Agent is connected. */
  serverId: string;
  /** Jobs the worker runs at once (1-16); omitted keeps the default. */
  slots?: number;
}

export function recipe(params: RecipeParams): DoRequestRecipe {
  const { executorId, serverId, slots } = params;
  const data: Record<string, string | number> = {
    executor_id: executorId,
    server_id: serverId,
  };
  if (slots) data.slots = slots;

  return {
    method: 'POST',
    url: '/v2/admin/workers/shared/install-on-server',
    data,
  };
}

// =============================================================================
//   Method
// =============================================================================

/**
 * Has the server's dPanel Agent install one of dPanel's shared workers.
 * Requires dpanel-admin. The install code never comes back.
 */
export function doPost(params: RecipeParams) {
  return apiDoPost<DTOs.WorkerServerInstallV1>({
    ...recipe(params),
  });
}
