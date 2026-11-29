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
  /** Check the servers again instead of reusing the last minute's check. */
  refresh?: boolean;
}

export function recipe(params: RecipeParams): GetRequestRecipe {
  const queryParams = createQueryParams({
    refresh: params.refresh ? 'true' : undefined,
  });
  const query = queryParams.toString();

  return {
    url: `/v2/admin/workers/shared${query ? `?${query}` : ''}`,
  };
}

// =============================================================================
//   Method
// =============================================================================

export type Dto = DTOs.AdminSharedWorkerListV2;

/** dPanel's shared workers. Requires the dpanel-admin role. */
export function useGet(params: WithApiGetOptions<RecipeParams>) {
  return useApiGet<Dto>(recipe(params), params.options);
}
