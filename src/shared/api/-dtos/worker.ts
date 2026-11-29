import { z } from 'zod';

/**
 * Private workers of a workspace (`/v1/workers`). Strings are read loosely so
 * a value the API adds later cannot crash a card; the feature narrows them.
 */

/** "vm" (token-authenticated host) or "github" (Actions workflow, OIDC). */
export const schemaWorkerTypeV1 = z.enum(['vm', 'github']);

/** "shared" runs jobs on dPanel's workers; "private" only on the list. */
export const schemaWorkersModeV1 = z.enum(['shared', 'private']);

/** One private worker. Secrets never appear here, only a token hint. */
export const schemaWorkerV1 = z.object({
  id: z.string(),
  name: z.string().optional(),
  type: z.string().optional(),
  executor_id: z.string().optional(),
  /** Last characters of a VM worker's token, e.g. "…a1b2". */
  token_hint: z.string().optional(),
  repository: z.string().optional(),
  workflow: z.string().optional(),
  ref: z.string().optional(),
  created_at: z.string().optional(),
  created_by: z.string().optional(),
  last_seen_at: z.string().nullish(),
});

/** The workspace a worker configuration belongs to. */
export const schemaWorkersScopeV1 = z.object({
  type: z.string().optional(),
  id: z.string().optional(),
});

/** A workspace's worker configuration (GET and PUT mode). */
export const schemaWorkersConfigV1 = z.object({
  scope: schemaWorkersScopeV1.optional(),
  mode: z.string().optional(),
  /** Value for DPANEL_EXECUTOR_WORKSPACE_ID, e.g. "group:5209…". */
  workspace_header: z.string().optional(),
  manager_url: z.string().optional(),
  workers: z.array(schemaWorkerV1).nullish(),
});

/**
 * The one-line command that installs a VM worker. Its single-use code works
 * for 2 hours.
 */
export const schemaWorkerInstallCommandV1 = z.object({
  /** Runs the installer through sudo. */
  command: z.string().optional(),
  /** The same for a shell that is already root. */
  root_command: z.string().optional(),
  /** The same with wget, for a machine without curl. */
  wget_command: z.string().optional(),
  expires_at: z.string().optional(),
});

/** How far a VM worker's latest install command got. */
export const schemaWorkerInstallStatusV1 = z.object({
  expires_at: z.string().nullish(),
  /** Set once the installer ran on a machine. */
  script_downloaded_at: z.string().nullish(),
  /** Set once the installer received the worker's settings. */
  redeemed_at: z.string().nullish(),
  /** True once the installed worker asked dPanel for jobs. */
  connected: z.boolean().optional(),
  last_seen_at: z.string().nullish(),
  /** Stable reason the install stopped (for example no_systemd), or ''. */
  install_reason: z.string().optional(),
  install_reason_text: z.string().optional(),
  install_reported_at: z.string().nullish(),
});

/**
 * An install a server's dPanel Agent started. It never holds the install
 * code: dPanel hands that to the agent only.
 */
export const schemaWorkerServerInstallV1 = z.object({
  server_id: z.string().optional(),
  executor_id: z.string().optional(),
  /** "started", or "running" when an install already runs there. */
  state: z.string().optional(),
  /** When the code the agent received stops working. */
  expires_at: z.string().optional(),
});

/**
 * A newly added worker, or a VM worker with a new token. A VM worker comes
 * with its install command; `token` and `env` come once, for an install by
 * hand; `workflow_yaml` for GitHub workers.
 */
export const schemaWorkerSecretV1 = z.object({
  worker: schemaWorkerV1,
  install: schemaWorkerInstallCommandV1.nullish(),
  token: z.string().optional(),
  env: z.record(z.string(), z.string()).nullish(),
  workflow_yaml: z.string().optional(),
  /** Set when the worker was added with server_id and its install started. */
  server_install: schemaWorkerServerInstallV1.nullish(),
  /** Why that install did not start; the worker is registered anyway. */
  server_install_error: z.string().optional(),
});

export type WorkerTypeV1 = z.infer<typeof schemaWorkerTypeV1>;
export type WorkersModeV1 = z.infer<typeof schemaWorkersModeV1>;
export type WorkerV1 = z.infer<typeof schemaWorkerV1>;
export type WorkersScopeV1 = z.infer<typeof schemaWorkersScopeV1>;
export type WorkersConfigV1 = z.infer<typeof schemaWorkersConfigV1>;
export type WorkerSecretV1 = z.infer<typeof schemaWorkerSecretV1>;
export type WorkerInstallCommandV1 = z.infer<
  typeof schemaWorkerInstallCommandV1
>;
export type WorkerInstallStatusV1 = z.infer<typeof schemaWorkerInstallStatusV1>;
export type WorkerServerInstallV1 = z.infer<typeof schemaWorkerServerInstallV1>;
