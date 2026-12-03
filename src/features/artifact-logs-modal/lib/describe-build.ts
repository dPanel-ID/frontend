import { installErrorCodeOf } from '@/entities/remote-build/lib/view';
import type {
  RemoteBuildDeployView,
  RemoteBuildHandoff,
  RemoteBuildView,
} from '@/entities/remote-build/rules';

import type {
  BuildProgressStatusV1,
  BuildProgressV1,
} from '@/shared/api/-dtos/application';
import type { StatusTone } from '@/shared/presentation/molecules/StatusPill';

import type { ArtifactLogsDeploy } from '../rules/types';

import { runElapsedMs } from './describe-progress';

// =============================================================================
//   Which build
// =============================================================================

/**
 * The build made for the server being looked at: one build exists per
 * server platform, and each lists the deploys that waited on it.
 */
export function pickRemoteBuild(
  builds: RemoteBuildView[],
  serverId: string | undefined,
): RemoteBuildView | null {
  if (builds.length === 0) return null;
  if (serverId) {
    const match = builds.find((build) =>
      build.deploys.some((deploy) => deploy.machineId === serverId),
    );
    if (match) return match;
  }
  return builds[0] ?? null;
}

/** What the build meant for the server being looked at, when it says. */
export function handoffFor(
  build: RemoteBuildView | null,
  serverId: string | undefined,
): RemoteBuildDeployView | null {
  if (!build || !serverId) return null;
  // The newest deploy of the server is listed last.
  const deploys = build.deploys.filter((d) => d.machineId === serverId);
  return deploys[deploys.length - 1] ?? null;
}

// =============================================================================
//   Overall status and time
// =============================================================================

export type OverallStatus =
  'waiting' | 'running' | 'succeeded' | 'failed' | 'cancelled' | 'unknown';

export const OVERALL_STATUS_TONE: Record<OverallStatus, StatusTone> = {
  waiting: 'info',
  running: 'info',
  succeeded: 'success',
  failed: 'danger',
  cancelled: 'neutral',
  unknown: 'neutral',
};

const FAILED_REMOTE = new Set(['failed', 'stalled', 'timed_out']);

function fromProgress(status: BuildProgressStatusV1): OverallStatus | null {
  switch (status) {
    case 'waiting':
      return 'waiting';
    case 'running':
      return 'running';
    case 'succeeded':
    case 'skipped':
      return 'succeeded';
    case 'failed':
      return 'failed';
    default:
      return null;
  }
}

function fromArtifact(status: string | undefined): OverallStatus {
  switch (status) {
    case 'ready':
      return 'succeeded';
    case 'progress':
      return 'running';
    case 'failed':
      return 'failed';
    case 'cancelled':
      return 'cancelled';
    default:
      return 'unknown';
  }
}

/**
 * How the build went for the server being looked at, from the most telling
 * source: GitHub while it is still building there, then the server's own
 * steps, then the build's stored state.
 */
export function overallStatus(input: {
  remote: RemoteBuildView | null;
  handoff: RemoteBuildDeployView | null;
  progress: BuildProgressV1 | undefined;
  artifactStatus?: string;
}): OverallStatus {
  const { artifactStatus, handoff, progress, remote } = input;

  if (remote?.active) return 'running';
  if (handoff?.handoff === 'stopped') return 'failed';

  const fromSteps = progress ? fromProgress(progress.status) : null;
  if (fromSteps) return fromSteps;

  if (remote) {
    if (remote.status === 'succeeded' && handoff?.handoff === 'pending') {
      return 'waiting';
    }
    if (FAILED_REMOTE.has(remote.status) && !handoff) return 'failed';
  }
  return fromArtifact(artifactStatus);
}

/** Time on GitHub plus time on the server; the stored time when neither. */
export function totalBuildMs(input: {
  remote: RemoteBuildView | null;
  progress: BuildProgressV1 | undefined;
  nowMs: number;
  buildSeconds?: number;
}): number {
  const { buildSeconds, nowMs, progress, remote } = input;
  const github = (remote?.githubSeconds ?? 0) * 1000;
  const server = progress ? runElapsedMs(progress.stages, nowMs) : 0;
  const total = github + server;
  if (total > 0) return total;
  return buildSeconds && buildSeconds > 0 ? buildSeconds * 1000 : 0;
}

/** The GitHub phase as a step status, for the timeline's icon. */
export function githubPhaseStatus(
  remote: RemoteBuildView,
): BuildProgressStatusV1 {
  if (remote.status === 'running' || remote.status === 'claimed') {
    return 'running';
  }
  if (remote.active) return 'waiting';
  if (remote.status === 'succeeded') return 'succeeded';
  if (FAILED_REMOTE.has(remote.status)) return 'failed';
  if (remote.status === 'cancelled' || remote.status === 'superseded') {
    return 'skipped';
  }
  return 'none';
}

// =============================================================================
//   Deploys
// =============================================================================

export const RELEASE_OUTCOMES = [
  'pending',
  'ready',
  'progress',
  'failed',
  'cancelled',
  'deleted',
  'deleting',
] as const;

export type ReleaseOutcome = (typeof RELEASE_OUTCOMES)[number] | 'unknown';

export const RELEASE_OUTCOME_TONE: Record<ReleaseOutcome, StatusTone> = {
  pending: 'neutral',
  ready: 'success',
  progress: 'info',
  failed: 'danger',
  cancelled: 'warning',
  deleted: 'neutral',
  deleting: 'info',
  unknown: 'neutral',
};

export type DeployOutcome =
  | { kind: 'handoff'; handoff: RemoteBuildHandoff }
  | { kind: 'release'; status: ReleaseOutcome };

export interface DeployRow {
  key: string;
  deploymentId: string;
  serverId: string;
  /** The server's name; empty when only its ID is known. */
  serverName: string;
  outcome: DeployOutcome;
  reused: boolean;
  message: string;
  /** The reason code shown as is. */
  code: string;
  /** The dictionary key of the next step for that code, if there is one. */
  hintKey: string;
}

function toReleaseOutcome(status: string): ReleaseOutcome {
  return (RELEASE_OUTCOMES as readonly string[]).includes(status)
    ? (status as ReleaseOutcome)
    : 'unknown';
}

/** Why a deploy did not use the build made on GitHub, and what to do next. */
function reasonOf(
  build: RemoteBuildView,
  deploy: RemoteBuildDeployView,
): Pick<DeployRow, 'code' | 'hintKey'> {
  if (deploy.handoff !== 'server' && deploy.handoff !== 'stopped') {
    return { code: '', hintKey: '' };
  }
  const install = installErrorCodeOf(deploy.message);
  if (install) return { code: install, hintKey: `installHint.${install}` };
  if (build.rawErrorCode && build.errorCode !== 'superseded') {
    return {
      code: build.rawErrorCode,
      hintKey: build.errorCode ? `errorHint.${build.errorCode}` : '',
    };
  }
  return { code: '', hintKey: '' };
}

/**
 * One row per deploy of the build. A build made on GitHub Actions says what
 * it meant for each deploy; a build made on the server has the releases.
 */
export function toDeployRows(input: {
  builds: RemoteBuildView[];
  deploys: ArtifactLogsDeploy[] | undefined;
}): DeployRow[] {
  const releases = input.deploys ?? [];
  const nameOf = (serverId: string, deploymentId: string) =>
    releases.find(
      (release) =>
        (serverId && release.serverId === serverId) ||
        (deploymentId && release.deploymentId === deploymentId),
    )?.serverName ?? '';

  if (input.builds.length > 0) {
    return input.builds.flatMap((build) =>
      build.deploys.map((deploy, index) => ({
        key: `${build.id}:${deploy.deploymentId}:${deploy.executionId}:${index}`,
        deploymentId: deploy.deploymentId,
        serverId: deploy.machineId,
        serverName: nameOf(deploy.machineId, deploy.deploymentId),
        outcome: { kind: 'handoff', handoff: deploy.handoff } as const,
        reused: deploy.reused,
        message: deploy.message,
        ...reasonOf(build, deploy),
      })),
    );
  }

  return releases.map((release, index) => ({
    key: `${release.deploymentId}:${index}`,
    deploymentId: release.deploymentId,
    serverId: release.serverId,
    serverName: release.serverName,
    outcome: {
      kind: 'release',
      status: toReleaseOutcome(release.status),
    } as const,
    reused: false,
    message: '',
    code: '',
    hintKey: '',
  }));
}
