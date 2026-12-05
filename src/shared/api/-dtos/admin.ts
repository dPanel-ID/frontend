import { z } from 'zod';

import { schemaPublicUser } from './execution';

/**
 * The queue workflow that holds an execution. Absent on the task when no
 * workflow holds it, for example after a restart lost it.
 */
export const schemaAdminTaskGatewayV2 = z.object({
  task_id: z.string().optional(),
  /** "queued" or "claimed"; read as a string so a new state cannot crash. */
  state: z.string().optional(),
  worker_id: z.string().optional(),
  queued_at: z.string().optional(),
  claimed_at: z.string().optional(),
  last_heartbeat_at: z.string().optional(),
});

/** An execution of any workspace that has not finished yet. */
export const schemaAdminTaskV2 = z.object({
  execution_id: z.string().optional(),
  type: z.string().optional(),
  /** "pending", "queued" or "running"; any other string is kept as-is. */
  status: z.string().optional(),
  workspace_id: z.string().optional(),
  machine_id: z.string().optional(),
  machine_hostname: z.string().optional(),
  module: z.string().optional(),
  module_id: z.string().optional(),
  created_at: z.string().optional(),
  started_at: z.string().optional(),
  handoff_at: z.string().optional(),
  last_event_at: z.string().optional(),
  last_event_message: z.string().optional(),
  idle_seconds: z.number().optional(),
  gateway: schemaAdminTaskGatewayV2.nullish(),
  can_reclaim: z.boolean().optional(),
  /** True when the task names a server that no longer exists. */
  server_deleted: z.boolean().optional(),
  /** Whether the task is safe to delete, and why. */
  cleanup: z
    .object({
      /** "safe_to_delete", "stale" or "active". */
      verdict: z.string().optional(),
      reasons: z.array(z.string()).nullish(),
    })
    .nullish(),
  /** Who started the task; never an email. */
  created_by: schemaPublicUser.nullish(),
});

/** What the API did when an administrator reclaimed a task. */
export const schemaAdminTaskReclaimV2 = z.object({
  execution_id: z.string().optional(),
  /** "requeued" or "restarted". */
  action: z.string().optional(),
  previous_worker_id: z.string().optional(),
});

/** What the API did when an administrator deleted (failed) a task. */
export const schemaAdminTaskDeleteV2 = z.object({
  execution_id: z.string().optional(),
  status: z.string().optional(),
  worker_stopped: z.boolean().optional(),
});

export type AdminTaskGatewayV2 = z.infer<typeof schemaAdminTaskGatewayV2>;
export type AdminTaskV2 = z.infer<typeof schemaAdminTaskV2>;
export type AdminTaskReclaimV2 = z.infer<typeof schemaAdminTaskReclaimV2>;
export type AdminTaskDeleteV2 = z.infer<typeof schemaAdminTaskDeleteV2>;

/** Where a resource lives: a team's workspace, or its owner's own. */
export const schemaAdminResourceWorkspaceV2 = z.object({
  /** "team" or "personal". */
  type: z.string().optional(),
  id: z.string().optional(),
  /** The team's name; absent for a personal workspace. */
  name: z.string().optional(),
});

/** A server, application, load balancer, domain or SSH key of anyone. */
export const schemaAdminResourceV2 = z.object({
  id: z.number().optional(),
  name: z.string().optional(),
  detail: z.string().optional(),
  kind: z.string().optional(),
  status: z.string().optional(),
  created_at: z.string().optional(),
  updated_at: z.string().optional(),
  /** A second line under the name, such as an application's repository. */
  subtitle: z.string().optional(),
  /** The type's own details; key names the label. */
  facts: z.array(z.object({ key: z.string(), value: z.string() })).nullish(),
  /** Resources tied to this one: how many, and the first few names. */
  related: z
    .array(
      z.object({
        key: z.string(),
        count: z.number().optional(),
        names: z.array(z.string()).nullish(),
      }),
    )
    .nullish(),
  workspace: schemaAdminResourceWorkspaceV2.nullish(),
  /** Who owns it; never an email. */
  owner: schemaPublicUser.nullish(),
});

/** One page of one resource type, with how many of each type exist. */
export const schemaAdminResourceListV2 = z.object({
  type: z.string().optional(),
  page: z.number().optional(),
  limit: z.number().optional(),
  total: z.number().optional(),
  counts: z.record(z.string(), z.number()).optional(),
  items: z.array(schemaAdminResourceV2).nullish(),
});

export type AdminResourceWorkspaceV2 = z.infer<
  typeof schemaAdminResourceWorkspaceV2
>;
export type AdminResourceV2 = z.infer<typeof schemaAdminResourceV2>;
export type AdminResourceListV2 = z.infer<typeof schemaAdminResourceListV2>;

/**
 * How long an execution waited for a worker, against the 3-minute pickup
 * budget. Strings are read as strings so a new class cannot crash.
 */
export const schemaExecutionPickupV2 = z.object({
  /** "shared", "private" or "agent". */
  pool: z.string().optional(),
  wait_ms: z.number().optional(),
  waiting: z.boolean().optional(),
  worker_id: z.string().optional(),
  /** "abnormal", "no_free_worker" or "server_busy"; empty within budget. */
  class: z.string().optional(),
  free_workers: z.array(z.string()).nullish(),
  /** "stalled_after_claim" or "long_step"; empty while it progresses. */
  stall: z.string().optional(),
  stall_step: z.string().optional(),
  stalled_at: z.string().optional(),
  message: z.string().optional(),
  stall_message: z.string().optional(),
});

/** Pickup waits of one pool over one window. */
export const schemaAdminPickupStatsV2 = z.object({
  pool: z.string().optional(),
  /** "1h" or "24h". */
  window: z.string().optional(),
  count: z.number().optional(),
  p50_ms: z.number().optional(),
  p95_ms: z.number().optional(),
  max_ms: z.number().optional(),
  over_budget: z.number().optional(),
});

/** One job that broke the pickup budget. */
export const schemaAdminPickupItemV2 = z.object({
  execution_id: z.string().optional(),
  organization_id: z.string().optional(),
  queued_at: z.string().optional(),
  claimed_at: z.string().optional(),
  crossed_at: z.string().optional(),
  note: z.string().optional(),
  stalled_worker_id: z.string().optional(),
  status: z.string().optional(),
  pickup: schemaExecutionPickupV2.nullish(),
});

/** A worker with a free slot right now. */
export const schemaAdminPickupWorkerV2 = z.object({
  worker_id: z.string().optional(),
  pool: z.string().optional(),
  scope: z.string().optional(),
  free_since: z.string().optional(),
});

/** The pickup budget across every workspace. */
export const schemaAdminPickupReportV2 = z.object({
  budget_seconds: z.number().optional(),
  long_step_seconds: z.number().optional(),
  sweep_every_seconds: z.number().optional(),
  /** False during the first poll after an API start. */
  presence_ready: z.boolean().optional(),
  stats: z.array(schemaAdminPickupStatsV2).nullish(),
  items: z.array(schemaAdminPickupItemV2).nullish(),
  free_workers: z.array(schemaAdminPickupWorkerV2).nullish(),
});

export type ExecutionPickupV2 = z.infer<typeof schemaExecutionPickupV2>;
export type AdminPickupStatsV2 = z.infer<typeof schemaAdminPickupStatsV2>;
export type AdminPickupItemV2 = z.infer<typeof schemaAdminPickupItemV2>;
export type AdminPickupWorkerV2 = z.infer<typeof schemaAdminPickupWorkerV2>;
export type AdminPickupReportV2 = z.infer<typeof schemaAdminPickupReportV2>;

/** A server a shared worker runs on. */
export const schemaAdminSharedWorkerServerRefV2 = z.object({
  id: z.string().optional(),
  hostname: z.string().optional(),
});

/** A server of the selected workspace, as the shared worker list checked it. */
export const schemaAdminSharedWorkerHostV2 = z.object({
  id: z.string().optional(),
  hostname: z.string().optional(),
  agent_version: z.string().optional(),
  agent_connected: z.boolean().optional(),
  /** True when its agent listed the workers on it. */
  checked: z.boolean().optional(),
  checked_at: z.string().nullish(),
  /** agent_offline, agent_too_old, check_failed or check_pending. */
  problem: z.string().optional(),
  /** The agent is not root: workers were found from their units only. */
  units_only: z.boolean().optional(),
});

/** The latest removal of a shared worker. */
export const schemaAdminSharedWorkerRemovalV2 = z.object({
  executor_id: z.string().optional(),
  server_id: z.string().optional(),
  requested_by: z.string().optional(),
  /** sent, started, removed, not_installed, failed or unknown. */
  state: z.string().optional(),
  reason: z.string().optional(),
  requested_at: z.string().optional(),
  updated_at: z.string().optional(),
});

/** One shared worker, on one server when it was found on one. */
export const schemaAdminSharedWorkerV2 = z.object({
  executor_id: z.string().optional(),
  /** server, install_record or seen; read as a string. */
  source: z.string().optional(),
  server: schemaAdminSharedWorkerServerRefV2.nullish(),
  connected: z.boolean().optional(),
  last_seen_at: z.string().nullish(),
  unit: z
    .object({
      active: z.string().optional(),
      sub_state: z.string().optional(),
    })
    .nullish(),
  unit_problem: z.string().optional(),
  executor_version: z.string().optional(),
  /** Claims held open now, one per idle slot. */
  free_slots: z.number().optional(),
  running_jobs: z.number().optional(),
  jobs_last_hour: z
    .object({
      claimed: z.number().optional(),
      finished: z.number().optional(),
    })
    .nullish(),
  last_pickup_at: z.string().nullish(),
  install: z
    .object({
      settings_written_at: z.string().nullish(),
      code_issued_at: z.string().nullish(),
      /** install_on_server or install_command. */
      action: z.string().optional(),
      /** Who issued the code: public profile only, {} when unknown. */
      by_user: schemaPublicUser.nullish(),
      connected_at: z.string().nullish(),
      reason: z.string().optional(),
      reason_text: z.string().optional(),
    })
    .nullish(),
  removal: schemaAdminSharedWorkerRemovalV2.nullish(),
  actions: z
    .object({
      restart: z.boolean().optional(),
      upgrade: z.boolean().optional(),
      remove: z.boolean().optional(),
      refusal: z.string().optional(),
      remove_refusal: z.string().optional(),
    })
    .nullish(),
});

/** dPanel's shared worker pool as the platform sees it. */
export const schemaAdminSharedWorkerListV2 = z.object({
  workers: z.array(schemaAdminSharedWorkerV2).nullish(),
  servers: z.array(schemaAdminSharedWorkerHostV2).nullish(),
  presence_ready: z.boolean().optional(),
  connected: z.number().optional(),
  checked_at: z.string().optional(),
  truncated: z.boolean().optional(),
});

/** The outcome of a restart, or the start of a removal. */
export const schemaAdminSharedWorkerActionV2 = z.object({
  executor_id: z.string().optional(),
  server_id: z.string().optional(),
  state: z.string().optional(),
  sub_state: z.string().optional(),
  execution_id: z.string().optional(),
});

/**
 * The start of an agent-only setup an administrator runs on a server of any
 * workspace. The job reinstalls the dPanel agent and gives it a new
 * telemetry token.
 */
export const schemaAdminServerSetupV2 = z.object({
  server_id: z.union([z.string(), z.number()]).optional(),
  execution_id: z.string().optional(),
  job_id: z.string().optional(),
  version: z.string().optional(),
});

export type AdminSharedWorkerHostV2 = z.infer<
  typeof schemaAdminSharedWorkerHostV2
>;
export type AdminSharedWorkerRemovalV2 = z.infer<
  typeof schemaAdminSharedWorkerRemovalV2
>;
export type AdminSharedWorkerV2 = z.infer<typeof schemaAdminSharedWorkerV2>;
export type AdminSharedWorkerListV2 = z.infer<
  typeof schemaAdminSharedWorkerListV2
>;
export type AdminSharedWorkerActionV2 = z.infer<
  typeof schemaAdminSharedWorkerActionV2
>;
export type AdminServerSetupV2 = z.infer<typeof schemaAdminServerSetupV2>;
