// A build made on GitHub Actions for one artifact and server platform
// (backend docs/applications/github-actions-build-api.md, §4.5).

/** Why a build on GitHub Actions did not succeed (contract §4.5). */
export const REMOTE_BUILD_ERROR_CODES = [
  'workflow_missing',
  'workflow_outdated',
  'app_permissions',
  'actions_disabled',
  'dispatch_failed',
  'no_claim',
  'no_progress',
  'timed_out',
  'run_ended',
  'build_failed',
  'action_failed',
  'output_refused',
  // Builds made before the output moved to release assets.
  'artifact_refused',
  'approval_timed_out',
  'approval_rejected',
  'target_unsupported',
  'repository_changed',
  'superseded',
] as const;

export type RemoteBuildErrorCode = (typeof REMOTE_BUILD_ERROR_CODES)[number];

/**
 * Why a server did not install a build made on GitHub Actions. dPanel puts
 * the code in the deploy's message, e.g. "… (checksum_mismatch): …".
 */
export const REMOTE_INSTALL_ERROR_CODES = [
  'download_failed',
  'checksum_mismatch',
  'unsafe_archive',
  'verify_timeout',
  'check_timed_out',
] as const;

export type RemoteInstallErrorCode =
  (typeof REMOTE_INSTALL_ERROR_CODES)[number];

export const REMOTE_BUILD_STATUSES = [
  'requested',
  'dispatched',
  'waiting_approval',
  'claimed',
  'running',
  'succeeded',
  'failed',
  'stalled',
  'timed_out',
  'cancelled',
  'superseded',
] as const;

export type RemoteBuildStatus =
  (typeof REMOTE_BUILD_STATUSES)[number] | 'unknown';

/** What a build meant for one deploy waiting on it. */
export type RemoteBuildHandoff =
  'pending' | 'prebuilt' | 'server' | 'stopped' | 'superseded';

/** Where a build ran. */
export type BuildPlace = 'server' | 'github_actions';

export interface RemoteBuildDeployView {
  deploymentId: string;
  executionId: string;
  machineId: string;
  handoff: RemoteBuildHandoff;
  reused: boolean;
  message: string;
}

export interface RemoteBuildOutputView {
  /** The draft release that holds the build. */
  release: string;
  /** The release asset, one per server platform. */
  asset: string;
  deleted: boolean;
  leftover: string;
}

export interface RemoteBuildView {
  id: string;
  /** The build (artifact) it was made for; empty on an older answer. */
  artifactId: string;
  status: RemoteBuildStatus;
  active: boolean;
  message: string;
  commit: string;
  shortCommit: string;
  ref: string;
  targetKey: string;
  runnerLabels: string[];
  runUrl: string;
  failedStep: string;
  logTail: string;
  sizeBytes: number | null;
  /** Why it did not succeed, when the code is one dPanel documents. */
  errorCode: RemoteBuildErrorCode | '';
  /** The raw code, shown as is, also when dPanel does not document it yet. */
  rawErrorCode: string;
  output: RemoteBuildOutputView | null;
  /** Time GitHub took, from dispatch to the result. */
  githubSeconds: number | null;
  /** The deploys waiting on this build, and what it meant for each. */
  deploys: RemoteBuildDeployView[];
  /** The newest time the build has: finished, claimed, dispatched or created. */
  at: string;
}
