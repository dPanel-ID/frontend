import { apiDoGet } from '@/shared/libs/api-client';
import type { GetRequestRecipe } from '@/shared/libs/api-client/rules/types';

import type { DTOs } from '.';

// =============================================================================
//   Recipe
// =============================================================================

export interface RecipeParams {
  applicationId: string;
}

export function recipe(params: RecipeParams): GetRequestRecipe {
  return {
    url: `/v1/application/${encodeURIComponent(params.applicationId)}/build-workflow`,
  };
}

// =============================================================================
//   Method
// =============================================================================

/** The GitHub Actions workflow file dPanel generates for the application, to copy. */
export function doGet(
  params: RecipeParams,
  options: { signal?: AbortSignal } = {},
) {
  return apiDoGet<DTOs.BuildWorkflowV1>(recipe(params), options);
}
