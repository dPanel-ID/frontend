import { createQueryParams, useApiGet } from '@/shared/libs/api-client';
import type {
  GetRequestRecipe,
  WithApiGetOptions,
} from '@/shared/libs/api-client/rules/types';

import type { DTOs } from '.';

// =============================================================================
//   Recipe
// =============================================================================

export interface RecipeParams {
  /** Window of the job list, as a Go duration such as "24h". */
  since?: string;
  /** Most jobs to return, newest first. */
  limit?: number;
}

export function recipe(params: RecipeParams): GetRequestRecipe {
  const { since = '24h', limit = 100 } = params;

  const queryParams = createQueryParams({ since, limit });

  return {
    url: `/v2/admin/pickups?${queryParams.toString()}`,
  };
}

// =============================================================================
//   Method
// =============================================================================

export type Dto = DTOs.AdminPickupReportV2;

/** The pickup budget of every workspace. Requires the dpanel-admin role. */
export function useGet(params: WithApiGetOptions<RecipeParams>) {
  return useApiGet<Dto>(recipe(params), params.options);
}
