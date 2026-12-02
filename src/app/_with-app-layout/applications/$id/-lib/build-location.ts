import type { DTOs } from '@/shared/api';
import {
  BaseResponseError,
  getApiErrorReason,
  getApiErrorStatus,
} from '@/shared/libs/api-client/lib/error';
import type { ResponseError } from '@/shared/libs/api-client/rules/types';
import type { StatusTone } from '@/shared/presentation/molecules/StatusPill';

import {
  BUILD_REFUSAL_REASONS,
  REMOTE_BUILD_ERROR_CODES,
  RUNNER_ARCHES,
  schemaBuildEnvironment,
  schemaBuildFallback,
  schemaBuildFlavour,
  schemaBuildOn,
  schemaForkActionRef,
  schemaRunnerLabel,
  schemaWorkflowState,
} from '../-rules/build-location';
import type {
  BuildDraftIssue,
  BuildDraftIssues,
  BuildFallback,
  BuildFlavour,
  BuildLocationDraft,
  BuildOn,
  BuildRefusalReason,
  RemoteBuildErrorCode,
  RunnerArch,
  WorkflowDelivery,
  WorkflowState,
} from '../-rules/build-location';

// =============================================================================
//   Build settings
// =============================================================================

export interface BuildSettingsView {
  available: boolean;
  unavailableReason: string;
  canChange: boolean;
  buildOn: BuildOn;
  fallback: BuildFallback;
  /** The application's own labels; an architecture left out uses the default. */
  runnerLabels: Partial<Record<RunnerArch, string[]>>;
  defaultRunnerLabels: Partial<Record<RunnerArch, string[]>>;
  environment: string;
  flavour: BuildFlavour;
  actionRef: string;
  repositoryName: string;
  defaultBranch: string;
  workflow: {
    path: string;
    version: number;
    state: WorkflowState;
    message: string;
    pullRequestUrl: string;
  };
  requirements: string[];
  /** The GitHub login that proved admin rights on the repository. */
  adminConfirmedBy: string;
  adminConfirmedAt: string;
}

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function textList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.map(text).filter(Boolean);
}

function labelsByArch(
  value: DTOs.RunnerLabelsV1 | null | undefined,
): Partial<Record<RunnerArch, string[]>> {
  const labels: Partial<Record<RunnerArch, string[]>> = {};
  if (!value || typeof value !== 'object') return labels;

  for (const arch of RUNNER_ARCHES) {
    const list = textList(value[arch]);
    if (list.length > 0) labels[arch] = list;
  }
  return labels;
}

/** Only an http(s) link is followed; anything else is dropped. */
export function safeHttpUrl(value: unknown): string {
  const url = text(value);
  return /^https?:\/\//i.test(url) ? url : '';
}

/**
 * Maps the API answer to what the card shows. Unknown or missing values fall
 * back to the API's defaults: build on the server, fall back to the server,
 * dPanel's pinned action, workflow state unknown.
 */
export function toBuildSettingsView(
  dto: DTOs.BuildSettingsV1 | null | undefined,
): BuildSettingsView {
  const raw = dto ?? {};
  const workflow = raw.workflow ?? {};
  const flavour = schemaBuildFlavour.catch('pinned').parse(raw.flavour);

  return {
    available: raw.available === true,
    unavailableReason: text(raw.unavailable_reason),
    canChange: raw.can_change === true,
    buildOn: schemaBuildOn.catch('server').parse(raw.build_on),
    fallback: schemaBuildFallback.catch('server').parse(raw.fallback),
    runnerLabels: labelsByArch(raw.runner_labels),
    defaultRunnerLabels: labelsByArch(raw.default_runner_labels),
    environment: text(raw.environment),
    flavour,
    actionRef: text(raw.action_ref),
    repositoryName: text(raw.repository?.full_name),
    defaultBranch: text(raw.repository?.default_branch),
    workflow: {
      path: text(workflow.path) || '.github/workflows/dpanel-build.yml',
      version: Number(workflow.version) || 0,
      state: schemaWorkflowState.catch('unknown').parse(workflow.state),
      message: text(workflow.message),
      pullRequestUrl: safeHttpUrl(workflow.pull_request_url),
    },
    requirements: textList(raw.requirements),
    adminConfirmedBy: text(raw.admin_confirmed_by),
    adminConfirmedAt: text(raw.admin_confirmed_at),
  };
}

/**
 * True when the card should not render at all: this dPanel has no build
 * setting yet (404/405/501), or the viewer may not read it (401/403).
 */
export function isBuildSettingsHidden(error: ResponseError): boolean {
  const code = getApiErrorStatus(error.error);
  return (
    code === 401 || code === 403 || code === 404 || code === 405 || code === 501
  );
}

/** What the card offers next to a refusal, beyond the hint text. */
export type BuildRefusalAction = 'connect_github' | 'install_github_app';

export interface BuildRefusal {
  /** The API's plain sentence, or our generic one when it sent none. */
  message: string;
  /** The stable code; empty when the API sent none or an unknown one. */
  reason: BuildRefusalReason | '';
  action: BuildRefusalAction | null;
}

const REFUSAL_ACTIONS: Partial<Record<BuildRefusalReason, BuildRefusalAction>> =
  {
    github_not_connected: 'connect_github',
    app_not_installed: 'install_github_app',
    app_no_repository_access: 'install_github_app',
  };

/**
 * Reads a refused build setting call: the plain `error` stays the message
 * (dPanel writes it for people), and the stable `reason` picks the next
 * step. The wording is never matched.
 */
export function toBuildRefusal(
  error: unknown,
  fallbackMessage: string,
): BuildRefusal {
  const code = getApiErrorReason(error);
  const reason = (BUILD_REFUSAL_REASONS as readonly string[]).includes(code)
    ? (code as BuildRefusalReason)
    : '';
  const message =
    error instanceof BaseResponseError ? error.rawError.trim() : '';

  return {
    message: message || fallbackMessage,
    reason,
    action: reason ? (REFUSAL_ACTIONS[reason] ?? null) : null,
  };
}

// =============================================================================
//   Draft and payload
// =============================================================================

/** The form's starting values: what is saved now. */
export function toBuildDraft(view: BuildSettingsView): BuildLocationDraft {
  const runnerLabels = {} as Record<RunnerArch, string>;
  for (const arch of RUNNER_ARCHES) {
    const labels = view.runnerLabels[arch];
    runnerLabels[arch] = labels?.length ? JSON.stringify(labels) : '';
  }

  return {
    buildOn: view.buildOn,
    fallback: view.fallback,
    runnerLabels,
    environment: view.environment,
    flavour: view.flavour,
    actionRef: view.flavour === 'fork' ? view.actionRef : '',
  };
}

export type RunnerLabelsParse =
  { ok: true; labels: string[] } | { ok: false; issue: BuildDraftIssue };

/**
 * Reads a runner label list typed as JSON, for example
 * `["self-hosted", "linux", "arm64"]`. Empty text means "use the default"
 * and gives an empty list.
 */
export function parseRunnerLabels(input: string): RunnerLabelsParse {
  const trimmed = input.trim();
  if (!trimmed) return { ok: true, labels: [] };

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return { ok: false, issue: 'runnerJson' };
  }

  if (!Array.isArray(parsed) || parsed.some((v) => typeof v !== 'string')) {
    return { ok: false, issue: 'runnerList' };
  }
  if (parsed.length === 0 || parsed.length > 10) {
    return { ok: false, issue: 'runnerCount' };
  }

  const labels = (parsed as string[]).map((label) => label.trim());
  if (labels.some((label) => !schemaRunnerLabel.safeParse(label).success)) {
    return { ok: false, issue: 'runnerLabel' };
  }

  return { ok: true, labels };
}

/** Problems that keep the draft from being saved, by field. */
export function validateBuildDraft(
  draft: BuildLocationDraft,
): BuildDraftIssues {
  const issues: BuildDraftIssues = {};

  for (const arch of RUNNER_ARCHES) {
    const result = parseRunnerLabels(draft.runnerLabels[arch]);
    if (!result.ok) issues[`runnerLabels.${arch}`] = result.issue;
  }

  if (!schemaBuildEnvironment.safeParse(draft.environment.trim()).success) {
    issues.environment = 'environment';
  }

  if (
    draft.flavour === 'fork' &&
    !schemaForkActionRef.safeParse(draft.actionRef.trim()).success
  ) {
    issues.actionRef = 'actionRef';
  }

  return issues;
}

function sameLabels(a: string[], b: string[]) {
  return a.length === b.length && a.every((label, index) => label === b[index]);
}

/**
 * The PUT body for what changed between the saved setting and the draft,
 * or `null` when nothing did. Assumes `validateBuildDraft` found no issue.
 */
export function toBuildSettingsPayload(
  view: BuildSettingsView,
  draft: BuildLocationDraft,
): DTOs.BuildSettingsPayloadV1 | null {
  const payload: DTOs.BuildSettingsPayloadV1 = {};

  if (draft.buildOn !== view.buildOn) payload.build_on = draft.buildOn;
  if (draft.fallback !== view.fallback) payload.fallback = draft.fallback;

  const runnerLabels: Record<string, string[]> = {};
  for (const arch of RUNNER_ARCHES) {
    const result = parseRunnerLabels(draft.runnerLabels[arch]);
    if (!result.ok) continue;
    if (!sameLabels(result.labels, view.runnerLabels[arch] ?? [])) {
      runnerLabels[arch] = result.labels;
    }
  }
  if (Object.keys(runnerLabels).length > 0) {
    payload.runner_labels = runnerLabels;
  }

  const environment = draft.environment.trim();
  if (environment !== view.environment) payload.environment = environment;

  if (draft.flavour !== view.flavour) payload.flavour = draft.flavour;
  if (draft.flavour === 'fork') {
    const actionRef = draft.actionRef.trim();
    if (view.flavour !== 'fork' || actionRef !== view.actionRef) {
      payload.action_ref = actionRef;
    }
  }

  return Object.keys(payload).length > 0 ? payload : null;
}

// =============================================================================
//   Workflow file
// =============================================================================

export const WORKFLOW_STATE_TONE: Record<WorkflowState, StatusTone> = {
  unknown: 'neutral',
  missing: 'warning',
  pending_pr: 'info',
  ready: 'success',
  // dPanel refuses builds from an older workflow file.
  outdated: 'danger',
  customised: 'info',
};

/** The one next step for a workflow state. */
export type WorkflowNextStep =
  'open_pull_request' | 'review_pull_request' | 'none';

export function workflowNextStep(
  workflow: BuildSettingsView['workflow'],
): WorkflowNextStep {
  if (workflow.state === 'missing' || workflow.state === 'outdated') {
    return 'open_pull_request';
  }
  if (workflow.state === 'pending_pr' && workflow.pullRequestUrl) {
    return 'review_pull_request';
  }
  return 'none';
}

export interface WorkflowFileView {
  path: string;
  content: string;
}

export interface WorkflowPullRequestView {
  delivery: WorkflowDelivery;
  pullRequestUrl: string;
  reason: string;
  file: WorkflowFileView | null;
}

/** Maps the pull request answer; an unknown delivery with a file is manual. */
export function toWorkflowPullRequestView(
  dto: DTOs.BuildWorkflowPullRequestV1 | null | undefined,
  fallbackPath: string,
): WorkflowPullRequestView {
  const raw = dto ?? {};
  const content = typeof raw.content === 'string' ? raw.content : '';
  const pullRequestUrl = safeHttpUrl(raw.pull_request_url);
  const delivery: WorkflowDelivery =
    raw.delivery === 'pull_request' && pullRequestUrl
      ? 'pull_request'
      : raw.delivery === 'present'
        ? 'present'
        : 'manual';

  return {
    delivery,
    pullRequestUrl,
    reason: text(raw.reason),
    file: content ? { path: text(raw.path) || fallbackPath, content } : null,
  };
}

export function toWorkflowFileView(
  dto: DTOs.BuildWorkflowV1 | null | undefined,
  fallbackPath: string,
): WorkflowFileView | null {
  const content = typeof dto?.content === 'string' ? dto.content : '';
  if (!content) return null;
  return { path: text(dto?.path) || fallbackPath, content };
}

// =============================================================================
//   Remote builds
// =============================================================================

export type RemoteBuildStatus =
  | 'requested'
  | 'dispatched'
  | 'waiting_approval'
  | 'claimed'
  | 'running'
  | 'succeeded'
  | 'failed'
  | 'stalled'
  | 'timed_out'
  | 'cancelled'
  | 'superseded'
  | 'unknown';

export type RemoteBuildHandoff =
  'pending' | 'prebuilt' | 'server' | 'stopped' | 'superseded';

const REMOTE_BUILD_STATUSES: RemoteBuildStatus[] = [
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
];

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

function toRemoteBuildStatus(value: unknown): RemoteBuildStatus {
  const status = text(value).toLowerCase() as RemoteBuildStatus;
  return REMOTE_BUILD_STATUSES.includes(status) ? status : 'unknown';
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

function idText(value: unknown): string {
  return typeof value === 'number' ? String(value) : text(value);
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

/** Minutes and seconds, for the GitHub build time. */
export function splitDuration(seconds: number): {
  minutes: number;
  seconds: number;
} {
  return { minutes: Math.floor(seconds / 60), seconds: seconds % 60 };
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
