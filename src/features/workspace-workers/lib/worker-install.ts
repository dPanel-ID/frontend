import type { DTOs } from '@/shared/api';

/**
 * Where a VM worker install stands: `waiting` until the command runs on a
 * machine, `started` once the installer ran there, `installing` once it
 * received the worker's settings, then `ready` when the worker connected,
 * `failed` when the installer reported why it stopped, or `expired` when the
 * code ran out before it was used.
 */
export type WorkerInstallPhase =
  | 'waiting'
  | 'started'
  | 'installing'
  | 'ready'
  | 'failed'
  | 'expired';

/** The install command as the dialog shows it. */
export interface WorkerInstallTicket {
  command: string;
  /** For a root shell (no sudo); '' when the API gave none. */
  rootCommand: string;
  /** With wget instead of curl; '' when the API gave none. */
  wgetCommand: string;
  /** When the single-use code stops working; null when unknown. */
  expiresAt: Date | null;
}

/** What the dialog shows about a running install. */
export interface WorkerInstallProgress {
  phase: WorkerInstallPhase;
  /** Stable reason the install stopped (for example no_systemd), or ''. */
  reason: string;
  /** What the reason means, from the API; '' without one. */
  reasonText: string;
}

function validDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** The ticket for an install command; null when there is no command. */
export function toWorkerInstallTicket(
  dto: DTOs.WorkerInstallCommandV1 | null | undefined,
): WorkerInstallTicket | null {
  const command = dto?.command?.trim() ?? '';
  if (!command) return null;

  return {
    command,
    rootCommand: dto?.root_command?.trim() ?? '',
    wgetCommand: dto?.wget_command?.trim() ?? '',
    expiresAt: validDate(dto?.expires_at),
  };
}

/**
 * The progress of an install from its status. A connected worker wins over
 * everything; a reported reason is a failure; a code that ran out unused is
 * expired; otherwise the furthest step the installer reached.
 */
export function workerInstallProgress(
  dto: DTOs.WorkerInstallStatusV1 | undefined,
  expired: boolean,
): WorkerInstallProgress {
  const none = { reason: '', reasonText: '' };
  if (dto?.connected) return { phase: 'ready', ...none };

  const reason = dto?.install_reason?.trim() ?? '';
  if (reason) {
    return {
      phase: 'failed',
      reason,
      reasonText: dto?.install_reason_text?.trim() ?? '',
    };
  }
  if (dto?.redeemed_at) return { phase: 'installing', ...none };
  if (expired) return { phase: 'expired', ...none };
  if (dto?.script_downloaded_at) return { phase: 'started', ...none };
  return { phase: 'waiting', ...none };
}

/** Milliseconds until the code expires; null when it never does here. */
export function msUntilExpiry(expiresAt: Date | null, now: number) {
  if (!expiresAt) return null;
  return Math.max(0, expiresAt.getTime() - now);
}
