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
