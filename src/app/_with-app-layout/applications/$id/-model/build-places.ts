import {
  SERVER_ONLY_INDEX,
  toBuildPlaceIndex,
} from '@/entities/remote-build/lib/place';
import type { BuildPlaceIndex } from '@/entities/remote-build/lib/place';
import { toRemoteBuildList } from '@/entities/remote-build/lib/view';

import { ApiApplication } from '@/shared/api';
import {
  getApiErrorReason,
  getApiErrorStatus,
} from '@/shared/libs/api-client/lib/error';

import { useSubscribe } from './events';

/** Builds on GitHub Actions read at once: enough for a few pages of builds. */
export const BUILD_PLACES_LIMIT = 50;

/**
 * Where the application's recent builds ran, by artifact, or null while that
 * is not known. A dPanel without builds on GitHub Actions (404/405/501, or
 * 503 `platform_not_ready`) builds everything on servers.
 */
export function useBuildPlaces(applicationId: string): BuildPlaceIndex | null {
  const [response, refresh] = ApiApplication.RemoteBuilds.$Id.useGet({
    applicationId,
    limit: BUILD_PLACES_LIMIT,
    options: {
      skip: !applicationId,
      // Background refreshes keep the last answer on screen.
      silentRefresh: true,
      refetchOnVisible: true,
    },
  });

  useSubscribe('@applications::detail/artifact-history-refresh', () =>
    refresh({ abortInFlight: false }),
  );
  useSubscribe('@applications::detail/deployment-history-refresh', () =>
    refresh({ abortInFlight: false }),
  );

  if (response.$status === 'success') {
    return toBuildPlaceIndex(toRemoteBuildList(response), BUILD_PLACES_LIMIT);
  }
  if (response.$status === 'loading' && response.prevData) {
    return toBuildPlaceIndex(
      toRemoteBuildList(response.prevData),
      BUILD_PLACES_LIMIT,
    );
  }
  if (response.$status === 'failed') {
    const code = getApiErrorStatus(response.error);
    if (code === 404 || code === 405 || code === 501) return SERVER_ONLY_INDEX;
    if (getApiErrorReason(response.error) === 'platform_not_ready') {
      return SERVER_ONLY_INDEX;
    }
  }
  return null;
}
