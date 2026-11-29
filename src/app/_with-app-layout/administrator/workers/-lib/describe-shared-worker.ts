import type { DTOs } from '@/shared/api';
import type { StatusTone } from '@/shared/presentation/molecules/StatusPill';

/** The worker's state, for its status badge. */
export type SharedWorkerStatus =
  'connected' | 'offline' | 'unitFailed' | 'removing' | 'removed';

/** Why an action is not allowed; keys of page.adminWorkers.refusals. */
export type SharedWorkerRefusal =
  | 'no_server'
  | 'server_not_in_workspace'
  | 'agent_offline'
  | 'agent_too_old'
  | 'not_found_on_server'
  | 'removing'
  | 'presence_unknown'
  | 'last_connected'
  | 'agent_not_root'
  | 'unknown';

const REFUSALS: readonly SharedWorkerRefusal[] = [
  'no_server',
  'server_not_in_workspace',
  'agent_offline',
  'agent_too_old',
  'not_found_on_server',
  'removing',
  'presence_unknown',
  'last_connected',
  'agent_not_root',
];

/** Where the row came from; keys of page.adminWorkers.list.sources. */
export type SharedWorkerSource = 'server' | 'install_record' | 'seen';

const REMOVAL_STATES = [
  'sent',
  'started',
  'removed',
  'not_installed',
  'failed',
  'unknown',
] as const;

export type SharedWorkerRemovalState = (typeof REMOVAL_STATES)[number];

/** One row of the shared worker list. */
export interface SharedWorkerRow {
  key: string;
  executorId: string;
  source: SharedWorkerSource;
  serverId: string;
  serverHostname: string;
  status: SharedWorkerStatus;
  lastSeenAt: string | null;
  /** systemd's ActiveState, '' when unknown. */
  unitActive: string;
  unitSubState: string;
  executorVersion: string;
  runningJobs: number;
  freeSlots: number;
  claimedLastHour: number;
  finishedLastHour: number;
  lastPickupAt: string | null;
  install: {
    settingsWrittenAt: string | null;
    codeIssuedAt: string | null;
    action: 'install_on_server' | 'install_command' | null;
    /** The issuer's display name; '' when unknown. */
    byName: string;
    /** True when someone issued it, even if their name is unknown. */
    byKnown: boolean;
    reasonText: string;
  };
  removal: {
    state: SharedWorkerRemovalState;
    active: boolean;
    reason: string;
  } | null;
  canRestart: boolean;
  canUpgrade: boolean;
  canRemove: boolean;
  refusal: SharedWorkerRefusal | null;
  removeRefusal: SharedWorkerRefusal | null;
}

/**
 * A person's public name: display name, else username. Never an ID, and
 * never something that looks like an email address.
 */
export function personName(
  user: { fullname?: string; username?: string } | null | undefined,
): string {
  for (const value of [user?.fullname, user?.username]) {
    const text = value?.trim() ?? '';
    if (text && !text.includes('@')) return text;
  }
  return '';
}

function refusalOf(value: string | undefined): SharedWorkerRefusal | null {
  const text = value?.trim() ?? '';
  if (!text) return null;
  return REFUSALS.find((refusal) => refusal === text) ?? 'unknown';
}

function sourceOf(value: string | undefined): SharedWorkerSource {
  if (value === 'server' || value === 'install_record') return value;
  return 'seen';
}

function removalOf(
  dto: DTOs.AdminSharedWorkerRemovalV2 | null | undefined,
): SharedWorkerRow['removal'] {
  if (!dto?.state) return null;
  const state =
    REMOVAL_STATES.find((known) => known === dto.state) ?? 'unknown';
  return {
    state,
    active: state === 'sent' || state === 'started',
    reason: dto.reason?.trim() ?? '',
  };
}

function statusOf(
  dto: DTOs.AdminSharedWorkerV2,
  removal: SharedWorkerRow['removal'],
): SharedWorkerStatus {
  if (removal?.active) return 'removing';
  if (removal?.state === 'removed' && !dto.connected) return 'removed';
  if (dto.connected) return 'connected';
  if (dto.unit?.active === 'failed') return 'unitFailed';
  return 'offline';
}

/** Turns one API worker into a row the list shows. */
export function toSharedWorkerRow(
  dto: DTOs.AdminSharedWorkerV2,
): SharedWorkerRow {
  const executorId = dto.executor_id?.trim() || '?';
  const serverId = dto.server?.id?.trim() ?? '';
  const removal = removalOf(dto.removal);
  const action = dto.install?.action;
  const actions = dto.actions ?? {};
  // A worker being removed must not offer another action on top.
  const removing = removal?.active ?? false;

  return {
    key: `${executorId}@${serverId}`,
    executorId,
    source: sourceOf(dto.source),
    serverId,
    serverHostname: dto.server?.hostname?.trim() || serverId,
    status: statusOf(dto, removal),
    lastSeenAt: dto.last_seen_at ?? null,
    unitActive: dto.unit?.active ?? '',
    unitSubState: dto.unit?.sub_state ?? '',
    executorVersion: dto.executor_version?.trim() ?? '',
    runningJobs: dto.running_jobs ?? 0,
    freeSlots: dto.free_slots ?? 0,
    claimedLastHour: dto.jobs_last_hour?.claimed ?? 0,
    finishedLastHour: dto.jobs_last_hour?.finished ?? 0,
    lastPickupAt: dto.last_pickup_at ?? null,
    install: {
      settingsWrittenAt: dto.install?.settings_written_at ?? null,
      codeIssuedAt: dto.install?.code_issued_at ?? null,
      action:
        action === 'install_on_server' || action === 'install_command'
          ? action
          : null,
      byName: personName(dto.install?.by_user),
      byKnown: dto.install?.by_user != null,
      reasonText: dto.install?.reason_text?.trim() ?? '',
    },
    removal,
    canRestart: !removing && actions.restart === true,
    canUpgrade: !removing && actions.upgrade === true,
    canRemove: !removing && actions.remove === true,
    refusal: refusalOf(actions.refusal),
    removeRefusal: removing ? 'removing' : refusalOf(actions.remove_refusal),
  };
}

/** The list's rows, in the API's order. */
export function toSharedWorkerRows(
  workers: DTOs.AdminSharedWorkerV2[] | null | undefined,
): SharedWorkerRow[] {
  return (workers ?? []).map(toSharedWorkerRow);
}

/** True while any removal may still change a server. */
export function anyRemovalRunning(rows: SharedWorkerRow[]): boolean {
  return rows.some((row) => row.removal?.active);
}

/** Totals for the overview tiles. */
export function summarizeSharedWorkers(rows: SharedWorkerRow[]) {
  return {
    claimedLastHour: rows.reduce((sum, row) => sum + row.claimedLastHour, 0),
  };
}

/** Servers of the workspace whose workers could not be listed. */
export function uncheckedServers(
  servers: DTOs.AdminSharedWorkerHostV2[] | null | undefined,
) {
  return (servers ?? []).filter((server) => !server.checked);
}

/** The status pill's tone for each worker status. */
export const SHARED_WORKER_STATUS_TONES: Record<
  SharedWorkerStatus,
  StatusTone
> = {
  connected: 'success',
  offline: 'warning',
  unitFailed: 'danger',
  removing: 'info',
  removed: 'neutral',
};
