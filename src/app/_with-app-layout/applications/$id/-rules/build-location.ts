import { z } from 'zod';

// Shapes of the "Where the build runs" setting (backend
// docs/applications/github-actions-build-api.md §4). The patterns mirror the
// API's own validation, so a value refused here would be refused there too.

export const BUILD_ON_VALUES = ['server', 'github_actions'] as const;
export const BUILD_FALLBACK_VALUES = ['server', 'none'] as const;
export const BUILD_FLAVOUR_VALUES = ['pinned', 'fork'] as const;
/** Architectures a runner label list may be given for. */
export const RUNNER_ARCHES = ['amd64', 'arm64'] as const;
export const WORKFLOW_STATES = [
  'unknown',
  'missing',
  'pending_pr',
  'ready',
  'outdated',
  'customised',
] as const;

export const schemaBuildOn = z.enum(BUILD_ON_VALUES);
export const schemaBuildFallback = z.enum(BUILD_FALLBACK_VALUES);
export const schemaBuildFlavour = z.enum(BUILD_FLAVOUR_VALUES);
export const schemaWorkflowState = z.enum(WORKFLOW_STATES);

export type BuildOn = z.infer<typeof schemaBuildOn>;
export type BuildFallback = z.infer<typeof schemaBuildFallback>;
export type BuildFlavour = z.infer<typeof schemaBuildFlavour>;
export type RunnerArch = (typeof RUNNER_ARCHES)[number];
export type WorkflowState = z.infer<typeof schemaWorkflowState>;

export const MAX_RUNNER_LABELS = 10;
export const MAX_RUNNER_LABEL_LENGTH = 100;

/** A runner label: printable, no spaces, quotes, commas or brackets. */
export const schemaRunnerLabel = z
  .string()
  .min(1)
  .max(MAX_RUNNER_LABEL_LENGTH)
  .regex(/^[A-Za-z0-9._:/+=@-]+$/);

export const schemaRunnerLabelList = z
  .array(schemaRunnerLabel)
  .min(1)
  .max(MAX_RUNNER_LABELS);

/** A GitHub environment name, or empty for none. */
export const schemaBuildEnvironment = z
  .string()
  .max(255)
  .regex(/^[A-Za-z0-9 ._-]*$/);

/** Your own copy of the build action, pinned to a full commit: owner/repo@<40 hex>. */
export const schemaForkActionRef = z
  .string()
  .regex(/^[A-Za-z0-9][A-Za-z0-9-]{0,38}\/[A-Za-z0-9._-]{1,100}@[0-9a-f]{40}$/);

/** What the person is editing, as typed. Runner labels stay text until saved. */
export interface BuildLocationDraft {
  buildOn: BuildOn;
  fallback: BuildFallback;
  runnerLabels: Record<RunnerArch, string>;
  environment: string;
  flavour: BuildFlavour;
  actionRef: string;
}

/** Why a draft field cannot be saved; each maps to an i18n key. */
export type BuildDraftIssue =
  | 'runnerJson'
  | 'runnerList'
  | 'runnerCount'
  | 'runnerLabel'
  | 'environment'
  | 'actionRef';

export type BuildDraftField =
  `runnerLabels.${RunnerArch}` | 'environment' | 'actionRef';

export type BuildDraftIssues = Partial<
  Record<BuildDraftField, BuildDraftIssue>
>;

/** How the workflow file reached the repository, after a pull request request. */
export type WorkflowDelivery = 'pull_request' | 'manual' | 'present';

/** Stable refusal codes of the build setting API (contract §4.7). */
export const BUILD_REFUSAL_REASONS = [
  'invalid_request',
  'invalid_setting',
  'application_not_found',
  'workspace_admin_required',
  'workspace_not_allowed',
  'not_github',
  'github_actions_unavailable',
  'app_not_installed',
  'app_no_repository_access',
  'github_not_connected',
  'repository_admin_required',
  'repository_push_required',
  'repository_changed',
  'github_unavailable',
  'sign_in_required',
  'workflow_unavailable',
  'internal_error',
] as const;

export type BuildRefusalReason = (typeof BUILD_REFUSAL_REASONS)[number];

/** Why a build on GitHub Actions did not succeed (contract §4.5). */
export const REMOTE_BUILD_ERROR_CODES = [
  'workflow_missing',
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
