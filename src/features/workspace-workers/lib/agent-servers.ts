import type { DTOs } from '@/shared/api';

import type { WorkerInstallTicket } from './worker-install';

/** The first dPanel Agent release that installs a worker on its server. */
export const WORKER_INSTALL_MIN_AGENT = 'v0.1.33';

/** An agent quiet for longer than this is not offered (5 minutes). */
const AGENT_QUIET_MS = 5 * 60 * 1000;

/**
 * Whether a server's agent can install a worker now: `online`, or why not.
 * dPanel checks again when the install is asked for.
 */
export type AgentInstallState = 'online' | 'quiet' | 'none' | 'old';

/** A server as the install picker shows it. */
export interface AgentServerOption {
  id: string;
  hostname: string;
  address: string;
  agent: AgentInstallState;
}

function releaseParts(tag: string): [number, number, number] | null {
  const match = /^v?(\d+)\.(\d+)\.(\d+)/.exec(tag.trim());
  if (!match) return null;
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

/** True when version is a release older than minimum, or not a release. */
export function agentOlderThan(version: string, minimum: string) {
  const current = releaseParts(version);
  const wanted = releaseParts(minimum);
  if (!wanted) return false;
  if (!current) return true;
  const [major, minor, patch] = current;
  const [wantedMajor, wantedMinor, wantedPatch] = wanted;
  if (major !== wantedMajor) return major < wantedMajor;
  if (minor !== wantedMinor) return minor < wantedMinor;
  return patch < wantedPatch;
}

/** The picker's view of a server; null for one without an ID. */
export function toAgentServerOption(
  machine: DTOs.MachineV1,
  now: number,
): AgentServerOption | null {
  const id = machine.id == null ? '' : String(machine.id).trim();
  if (!id) return null;

  const lastSeen = machine.agent?.last_seen_at
    ? new Date(machine.agent.last_seen_at).getTime()
    : Number.NaN;
  const version =
    machine.agent_version?.trim() || machine.agent?.version?.trim() || '';

  let agent: AgentInstallState = 'online';
  if (Number.isNaN(lastSeen) || machine.agent?.reporting === 'never') {
    agent = 'none';
  } else if (now - lastSeen > AGENT_QUIET_MS) {
    agent = 'quiet';
  } else if (version && agentOlderThan(version, WORKER_INSTALL_MIN_AGENT)) {
    agent = 'old';
  }

  return {
    id,
    hostname: machine.hostname?.trim() || id,
    address: machine.address?.trim() || machine.lan_address?.trim() || '',
    agent,
  };
}

/**
 * A ticket for an install a server's agent runs: there is no command to
 * show, only the code's expiry, which ends following it.
 */
export function toServerInstallTicket(
  dto: DTOs.WorkerServerInstallV1 | null | undefined,
): WorkerInstallTicket {
  const expires = dto?.expires_at ? new Date(dto.expires_at) : null;
  return {
    command: '',
    rootCommand: '',
    wgetCommand: '',
    expiresAt: expires && !Number.isNaN(expires.getTime()) ? expires : null,
  };
}

/** Parses the optional slot count: undefined when empty, null when wrong. */
export function parseSlots(value: string): number | undefined | null {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  if (!/^\d{1,2}$/.test(trimmed)) return null;
  const slots = Number(trimmed);
  return slots >= 1 && slots <= 16 ? slots : null;
}
