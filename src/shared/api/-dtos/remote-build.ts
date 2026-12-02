// Build on GitHub Actions (backend docs/applications/github-actions-build-api.md, §4).
// Every field may be missing or null on an older or partial answer; the
// application detail slice maps these to a view model before showing them.

export type BuildOnV1 = 'server' | 'github_actions';

export type BuildFallbackV1 = 'server' | 'none';

export type BuildFlavourV1 = 'pinned' | 'fork';

export type BuildWorkflowStateV1 =
  'unknown' | 'missing' | 'pending_pr' | 'ready' | 'outdated' | 'customised';

/** Runner labels per architecture (`amd64`, `arm64`). */
export type RunnerLabelsV1 = Record<string, string[] | null>;

export interface BuildSettingsRepositoryV1 {
  full_name?: string;
  id?: string | number;
  owner_id?: string | number;
  default_branch?: string;
}

export interface BuildSettingsWorkflowV1 {
  path?: string;
  version?: number;
  state?: BuildWorkflowStateV1 | string;
  message?: string;
  pull_request_url?: string;
}

export interface BuildSettingsV1 {
  application_id?: string | number;
  available?: boolean;
  unavailable_reason?: string;
  can_change?: boolean;
  build_on?: BuildOnV1 | string;
  fallback?: BuildFallbackV1 | string;
  runner_labels?: RunnerLabelsV1 | null;
  default_runner_labels?: RunnerLabelsV1 | null;
  environment?: string;
  flavour?: BuildFlavourV1 | string;
  action_ref?: string;
  allowed_job_workflow_refs?: string[] | null;
  repository?: BuildSettingsRepositoryV1 | null;
  workflow?: BuildSettingsWorkflowV1 | null;
  requirements?: string[] | null;
  /** The GitHub login that proved admin rights on the repository, and when. */
  admin_confirmed_by?: string;
  admin_confirmed_at?: string | null;
  updated_at?: string | null;
}

/** PUT body: fields left out keep their stored value. */
export interface BuildSettingsPayloadV1 {
  build_on?: BuildOnV1;
  fallback?: BuildFallbackV1;
  /** An empty list removes that architecture's own labels. */
  runner_labels?: Record<string, string[]>;
  environment?: string;
  flavour?: BuildFlavourV1;
  action_ref?: string;
  allowed_job_workflow_refs?: string[];
}

export interface BuildWorkflowV1 {
  path?: string;
  version?: number;
  content?: string;
  requirements?: string[] | null;
}

export type BuildWorkflowDeliveryV1 = 'pull_request' | 'manual' | 'present';

export interface BuildWorkflowPullRequestV1 {
  delivery?: BuildWorkflowDeliveryV1 | string;
  pull_request_url?: string;
  branch?: string;
  reason?: string;
  path?: string;
  content?: string;
}

export type RemoteBuildStatusV1 =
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
  | 'superseded';

export type RemoteBuildHandoffV1 =
  '' | 'prebuilt' | 'server' | 'stopped' | 'superseded';

/** Where a build made on GitHub Actions is kept: a draft release asset. */
export interface RemoteBuildOutputV1 {
  provider?: string;
  container_id?: string;
  /** The draft release, `dpanel-build-<artifact ID>`. */
  container_name?: string;
  /** The release asset, one per server platform. */
  name?: string;
  id?: string;
  deleted_at?: string | null;
  /** What stayed on GitHub when dPanel could not delete it. */
  leftover?: string;
}

/** One deploy waiting on a build, and what the build meant for it. */
export interface RemoteBuildDeployV1 {
  deployment_id?: string | number;
  execution_id?: string;
  machine_id?: string | number;
  handoff?: RemoteBuildHandoffV1 | string;
  /** True when the build had been made earlier for the same artifact and platform. */
  reused?: boolean;
  /** Plain reason written by dPanel, with the server's code when it refused. */
  message?: string;
  handoff_at?: string | null;
}

export interface RemoteBuildV1 {
  id: string;
  application_id?: string | number;
  artifact_id?: string | number;
  /** Before one build per artifact and platform: the single deploy's ID. */
  deployment_id?: string | number;
  /** Before one build per artifact and platform: the single deploy's job. */
  execution_id?: string;
  commit?: string;
  ref?: string;
  target_key?: string;
  runner_labels?: string[] | null;
  status?: RemoteBuildStatusV1 | string;
  /** Before one build per artifact and platform: the single deploy's handoff. */
  handoff?: RemoteBuildHandoffV1 | string;
  /** Plain reason written by dPanel; never upstream text. */
  message?: string;
  /** Stable reason of a build that did not succeed, e.g. `workflow_missing`. */
  error_code?: string;
  failed_step?: string;
  /** The last lines of the failed step, already masked by the action. */
  log_tail?: string;
  run_url?: string;
  size_bytes?: number | null;
  sha256?: string;
  output?: RemoteBuildOutputV1 | null;
  /** Time GitHub took, from dispatch to the result. */
  github_build_seconds?: number | null;
  deploys?: RemoteBuildDeployV1[] | null;
  dispatched_at?: string | null;
  claimed_at?: string | null;
  finished_at?: string | null;
  created_at?: string | null;
}

export interface RemoteBuildListV1 {
  builds?: RemoteBuildV1[] | null;
}
