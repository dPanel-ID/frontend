import type { DoRequestRecipe } from '@/shared/libs/api-client/rules/types';

import { apiDoPost } from '../libs/api-client';

import { schemaAdminServerSetupV2 } from './-dtos/admin';

import type { DTOs } from '.';

// =============================================================================
//   Recipe
// =============================================================================

export interface RecipeParams {
  /** The server, in any workspace. */
  serverId: string;
}

export function recipe(params: RecipeParams): DoRequestRecipe {
  return {
    method: 'POST',
    url: `/v2/admin/servers/${encodeURIComponent(params.serverId)}/setup`,
  };
}

// =============================================================================
//   Method
// =============================================================================

/**
 * Runs a forced, agent-only setup on the server: the dPanel agent is
 * reinstalled and gets a new telemetry token. Answers with the job that does
 * it. Requires dpanel-admin.
 */
export function doPost(params: RecipeParams) {
  return apiDoPost<DTOs.AdminServerSetupV2>({
    ...recipe(params),
  });
}

/** The job ID to show, whichever name the API gives it. */
export function jobIdOf(dto: DTOs.AdminServerSetupV2): string | undefined {
  const parsed = schemaAdminServerSetupV2.safeParse(dto);
  if (!parsed.success) return undefined;
  return parsed.data.execution_id || parsed.data.job_id || undefined;
}
