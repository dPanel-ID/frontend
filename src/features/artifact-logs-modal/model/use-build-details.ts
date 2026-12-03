import { useEffect } from 'react';

import { toRemoteBuildList } from '@/entities/remote-build/lib/view';
import type { RemoteBuildView } from '@/entities/remote-build/rules';

import { ApiApplication } from '@/shared/api';
import type { BuildProgressV1 } from '@/shared/api/-dtos/application';
import {
  getApiErrorReason,
  getApiErrorStatus,
} from '@/shared/libs/api-client/lib/error';

import {
  BUILD_PROGRESS_POLL_MS,
  isBuildActive,
} from '../lib/describe-progress';
import type { ArtifactLogsModalProps } from '../rules/types';

/** Builds made for one artifact: one per server platform, a handful at most. */
const REMOTE_BUILDS_LIMIT = 10;

export type RemoteBuildsState =
  | { status: 'loading' }
  | { status: 'failed' }
  | { status: 'ready'; builds: RemoteBuildView[] };

export interface BuildDetails {
  remote: RemoteBuildsState;
  /** The server's steps; undefined until the first answer. */
  progress: BuildProgressV1 | undefined;
  progressFailed: boolean;
  /** True while anything can still change, so the view keeps time ticking. */
  active: boolean;
  refreshRemote: () => void;
  refreshProgress: () => void;
}

/**
 * Everything the modal knows about one build on one server: the builds made
 * on GitHub Actions for it (none when it was built on the server) and the
 * server's own steps. Both refresh while the build is still moving.
 */
export function useBuildDetails(props: ArtifactLogsModalProps): BuildDetails {
  const { applicationId, artifactId, serverId } = props;

  const [remoteResponse, refreshRemote] =
    ApiApplication.RemoteBuilds.$Id.useGet({
      applicationId,
      artifactId,
      limit: REMOTE_BUILDS_LIMIT,
      options: { silentRefresh: true },
    });
  const [progressResponse, refreshProgress] =
    ApiApplication.BuildProgress.$Id.useGet({
      applicationId,
      artifactId,
      machineId: serverId,
    });

  const remote = toRemoteState(remoteResponse);
  const progress =
    progressResponse.$status === 'success'
      ? progressResponse
      : progressResponse.$status === 'loading'
        ? progressResponse.prevData
        : undefined;

  const remoteActive =
    remote.status === 'ready' && remote.builds.some((build) => build.active);
  const active = remoteActive || isBuildActive(progress);

  useEffect(() => {
    if (!active) return undefined;
    const timer = window.setInterval(() => {
      refreshProgress();
      refreshRemote({ abortInFlight: false, background: true });
    }, BUILD_PROGRESS_POLL_MS);
    return () => window.clearInterval(timer);
  }, [active, refreshProgress, refreshRemote]);

  return {
    remote,
    progress,
    progressFailed: progressResponse.$status === 'failed',
    active,
    refreshRemote: () => refreshRemote(),
    refreshProgress: () => refreshProgress(),
  };
}

function toRemoteState(
  response: ReturnType<typeof ApiApplication.RemoteBuilds.$Id.useGet>[0],
): RemoteBuildsState {
  if (response.$status === 'success') {
    return { status: 'ready', builds: toRemoteBuildList(response) };
  }
  if (response.$status === 'loading') {
    return response.prevData
      ? { status: 'ready', builds: toRemoteBuildList(response.prevData) }
      : { status: 'loading' };
  }
  if (response.$status === 'failed') {
    // A dPanel without builds on GitHub Actions builds everything on servers.
    const code = getApiErrorStatus(response.error);
    if (
      code === 404 ||
      code === 405 ||
      code === 501 ||
      getApiErrorReason(response.error) === 'platform_not_ready'
    ) {
      return { status: 'ready', builds: [] };
    }
    return { status: 'failed' };
  }
  return { status: 'loading' };
}
