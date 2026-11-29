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
  /** A server of the workspace whose dPanel Agent is connected. */
  serverId: string;
  /** Jobs the worker runs at once (1-16); omitted keeps the default. */
  slots?: number;
}

export function recipe(params: RecipeParams): DoRequestRecipe {
  const { id, serverId, slots, workspaceId } = params;

  return {
    method: 'POST',
    url: `/v1/workers/${encodeURIComponent(id)}/install-on-server`,
    headers: workspaceHeaders(workspaceId),
    data: slots ? { server_id: serverId, slots } : { server_id: serverId },
  };
}

// =============================================================================
//   Method
// =============================================================================

/**
 * Has the server's dPanel Agent install the VM worker. dPanel hands the
 * install code to the agent only; the answer never holds it.
 */
export function doPost(params: RecipeParams) {
  return apiDoPost<DTOs.WorkerServerInstallV1>({
    ...recipe(params),
  });
}
