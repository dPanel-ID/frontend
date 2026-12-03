import type { DTOs } from '@/shared/api';
import type { StatusTone } from '@/shared/presentation/molecules/StatusPill';

import {
  REMOTE_BUILD_ERROR_CODES,
  REMOTE_BUILD_STATUSES,
  REMOTE_INSTALL_ERROR_CODES,
} from '../rules';
import type {
  RemoteBuildDeployView,
  RemoteBuildErrorCode,
  RemoteBuildHandoff,
  RemoteBuildOutputView,
  RemoteBuildStatus,
  RemoteBuildView,
  RemoteInstallErrorCode,
} from '../rules';

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function textList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.map(text).filter(Boolean);
}

function idText(value: unknown): string {
  return typeof value === 'number' ? String(value) : text(value);
}

/** Only an http(s) link is followed; anything else is dropped. */
export function safeHttpUrl(value: unknown): string {
  const url = text(value);
  return /^https?:\/\//i.test(url) ? url : '';
}

const ACTIVE_REMOTE_BUILD_STATUSES = new Set<RemoteBuildStatus>([
  'requested',
  'dispatched',
  'waiting_approval',
  'claimed',
  'running',
]);

export const REMOTE_BUILD_STATUS_TONE: Record<RemoteBuildStatus, StatusTone> = {
  requested: 'info',
  dispatched: 'info',
  waiting_approval: 'warning',
  claimed: 'info',
  running: 'info',
  succeeded: 'success',
  failed: 'danger',
  stalled: 'danger',
  timed_out: 'danger',
  cancelled: 'neutral',
  superseded: 'neutral',
  unknown: 'neutral',
};

export const REMOTE_BUILD_HANDOFF_TONE: Record<RemoteBuildHandoff, StatusTone> =
  {
    pending: 'neutral',
    prebuilt: 'success',
    server: 'warning',
    stopped: 'danger',
    superseded: 'neutral',
  };

function toRemoteBuildStatus(value: unknown): RemoteBuildStatus {
  const status = text(value).toLowerCase();
  return (REMOTE_BUILD_STATUSES as readonly string[]).includes(status)
    ? (status as RemoteBuildStatus)
    : 'unknown';
}

function toRemoteBuildHandoff(value: unknown): RemoteBuildHandoff {
  const handoff = text(value).toLowerCase();
  return handoff === 'prebuilt' ||
    handoff === 'server' ||
    handoff === 'stopped' ||
    handoff === 'superseded'
    ? handoff
    : 'pending';
}

function toRemoteBuildErrorCode(value: unknown): RemoteBuildErrorCode | '' {
  const code = text(value).toLowerCase();
  return (REMOTE_BUILD_ERROR_CODES as readonly string[]).includes(code)
    ? (code as RemoteBuildErrorCode)
    : '';
}

function toRemoteBuildDeploys(
  dto: DTOs.RemoteBuildV1,
): RemoteBuildDeployView[] {
  if (Array.isArray(dto.deploys)) {
    const deploys: Array<DTOs.RemoteBuildDeployV1 | null> = dto.deploys;
    return deploys
      .filter((deploy): deploy is DTOs.RemoteBuildDeployV1 => !!deploy)
      .map((deploy) => ({
        deploymentId: idText(deploy.deployment_id),
        executionId: text(deploy.execution_id),
        machineId: idText(deploy.machine_id),
        handoff: toRemoteBuildHandoff(deploy.handoff),
        reused: deploy.reused === true,
        message: text(deploy.message),
      }));
  }

  // An answer from before one build per artifact and platform: the build
  // carried its single deploy's fields itself.
  const deploymentId = idText(dto.deployment_id);
  const handoff = toRemoteBuildHandoff(dto.handoff);
  if (!deploymentId && handoff === 'pending') return [];
  return [
    {
      deploymentId,
      executionId: text(dto.execution_id),
      machineId: '',
      handoff,
      reused: false,
      message: '',
    },
  ];
}

function toRemoteBuildOutput(
  dto: DTOs.RemoteBuildOutputV1 | null | undefined,
): RemoteBuildOutputView | null {
  const asset = text(dto?.name);
  const release = text(dto?.container_name);
  if (!asset && !release) return null;
  return {
    release,
    asset,
    deleted: !!text(dto?.deleted_at),
    leftover: text(dto?.leftover),
  };
}

export function toRemoteBuildView(dto: DTOs.RemoteBuildV1): RemoteBuildView {
  const status = toRemoteBuildStatus(dto.status);
  const commit = text(dto.commit);
  const ref = text(dto.ref).replace(/^refs\/heads\//, '');
  const size = Number(dto.size_bytes);
  const seconds = Number(dto.github_build_seconds);

  return {
    // Older answers may carry a number.
    id: String(dto.id).trim(),
    artifactId: idText(dto.artifact_id),
    status,
    active: ACTIVE_REMOTE_BUILD_STATUSES.has(status),
    message: text(dto.message),
    commit,
    shortCommit: commit.slice(0, 7),
    ref,
    targetKey: text(dto.target_key),
    runnerLabels: textList(dto.runner_labels),
    runUrl: safeHttpUrl(dto.run_url),
    failedStep: text(dto.failed_step),
    logTail: typeof dto.log_tail === 'string' ? dto.log_tail.trimEnd() : '',
    sizeBytes: Number.isFinite(size) && size > 0 ? size : null,
    errorCode: toRemoteBuildErrorCode(dto.error_code),
    rawErrorCode: text(dto.error_code),
    output: toRemoteBuildOutput(dto.output),
    githubSeconds:
      Number.isFinite(seconds) && seconds > 0 ? Math.round(seconds) : null,
    deploys: toRemoteBuildDeploys(dto),
    at:
      text(dto.finished_at) ||
      text(dto.claimed_at) ||
      text(dto.dispatched_at) ||
      text(dto.created_at),
  };
}

export function toRemoteBuildList(
  dto: DTOs.RemoteBuildListV1 | null | undefined,
): RemoteBuildView[] {
  // A malformed answer may hold nulls.
  const builds: Array<DTOs.RemoteBuildV1 | null> = Array.isArray(dto?.builds)
    ? dto.builds
    : [];
  return builds
    .filter((build): build is DTOs.RemoteBuildV1 => !!build && !!build.id)
    .map(toRemoteBuildView);
}

/** Minutes and seconds, for the GitHub build time. */
export function splitDuration(seconds: number): {
  minutes: number;
  seconds: number;
} {
  return { minutes: Math.floor(seconds / 60), seconds: seconds % 60 };
}

/**
 * The server's code in a deploy message such as "The server did not install
 * the build made on GitHub Actions (checksum_mismatch): …", when dPanel
 * documents it.
 */
export function installErrorCodeOf(
  message: string,
): RemoteInstallErrorCode | '' {
  const code = /\(([a-z_]+)\)/.exec(message)?.[1] ?? '';
  return (REMOTE_INSTALL_ERROR_CODES as readonly string[]).includes(code)
    ? (code as RemoteInstallErrorCode)
    : '';
}
