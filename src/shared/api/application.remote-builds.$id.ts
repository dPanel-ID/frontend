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
  applicationId: string;
  /** 1–50; the API defaults to 20. */
  limit?: number;
  /** Only the builds made for this artifact, one per server platform. */
  artifactId?: string;
}

export function recipe(params: RecipeParams): GetRequestRecipe {
  const { applicationId, artifactId, limit } = params;
  const query = createQueryParams({
    limit,
    artifact_id: artifactId,
  }).toString();

  return {
    url: `/v1/application/${encodeURIComponent(applicationId)}/remote-builds${query ? `?${query}` : ''}`,
  };
}

export type Dto = DTOs.RemoteBuildListV1;

// =============================================================================
//   Method
// =============================================================================

/** The application's recent builds on GitHub Actions, newest first. */
export function useGet(params: WithApiGetOptions<RecipeParams>) {
  return useApiGet<Dto>(recipe(params), params.options);
}
