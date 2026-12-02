import { apiDoPost } from '@/shared/libs/api-client';
import type { DoRequestRecipe } from '@/shared/libs/api-client/rules/types';

import type { DTOs } from '.';

// =============================================================================
//   Recipe
// =============================================================================

export interface RecipeParams {
  applicationId: string;
}

export function recipe(params: RecipeParams): DoRequestRecipe {
  return {
    method: 'POST',
    url: `/v1/application/${encodeURIComponent(params.applicationId)}/build-workflow/pull-request`,
  };
}

// =============================================================================
//   Method
// =============================================================================

/**
 * Opens a pull request that adds the workflow file. When dPanel may not open
 * one, `delivery` is `manual` and the file comes back for copy-paste.
 */
export function doPost(params: RecipeParams) {
  return apiDoPost<DTOs.BuildWorkflowPullRequestV1>(recipe(params));
}
