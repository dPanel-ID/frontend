import { apiDoPost, useApiGet } from '@/shared/libs/api-client';
import type {
  DoRequestRecipe,
  GetRequestRecipe,
  WithApiGetOptions,
} from '@/shared/libs/api-client/rules/types';

import type { DTOs } from '.';

// =============================================================================
//   Recipe
// =============================================================================

export interface RecipeParams {
  applicationId: string;
}

export function recipe(params: RecipeParams): GetRequestRecipe {
  return {
    url: `/v1/application/${encodeURIComponent(params.applicationId)}/build-settings`,
  };
}

export interface PutRecipeParams extends RecipeParams {
  payload: DTOs.BuildSettingsPayloadV1;
}

export function recipePut(params: PutRecipeParams): DoRequestRecipe {
  return {
    method: 'PUT',
    url: recipe(params).url,
    data: params.payload,
  };
}

export type Dto = DTOs.BuildSettingsV1;

// =============================================================================
//   Method
// =============================================================================

/** Where the application builds (its server or GitHub Actions), and what that needs. */
export function useGet(params: WithApiGetOptions<RecipeParams>) {
  return useApiGet<Dto>(recipe(params), params.options);
}

/** Changes the build location; workspace admins only. Answers like `useGet`. */
export function doPut(params: PutRecipeParams) {
  return apiDoPost<Dto>({
    ...recipePut(params),
  });
}
