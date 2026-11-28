import { useEffect, useState } from 'react';

import { ApiWorkers } from '@/shared/api';
import type { DTOs } from '@/shared/api';
import { apiDoGet } from '@/shared/libs/api-client';

import { msUntilExpiry, workerInstallProgress } from '../lib/worker-install';
import type { WorkerInstallTicket } from '../lib/worker-install';

/** How often the dialog asks how far the install got. */
const STATUS_POLL_MS = 4000;

interface Params {
  workspaceId: string;
  workerId: string;
  ticket: WorkerInstallTicket | null;
  /** Called once when the worker connects, to refresh the list. */
  onConnected?: () => void;
}

/**
 * Follows a VM worker's install command until its worker connects, the
 * installer reports why it stopped, or the code expires unused.
 */
export default function useWorkerInstallStatus(params: Params) {
  const { onConnected, ticket, workerId, workspaceId } = params;
  const [status, setStatus] = useState<DTOs.WorkerInstallStatusV1>();
  const [expired, setExpired] = useState(false);

  const progress = workerInstallProgress(status, expired);
  const isFollowing =
    ticket != null &&
    (progress.phase === 'waiting' ||
      progress.phase === 'started' ||
      progress.phase === 'installing');

  useEffect(() => {
    setStatus(undefined);
    setExpired(false);
  }, [ticket]);

  useEffect(() => {
    if (!isFollowing) return undefined;

    const controller = new AbortController();
    let timer: number | undefined;

    const poll = async () => {
      const response = await apiDoGet<DTOs.WorkerInstallStatusV1>(
        ApiWorkers.$Id.InstallStatus.recipe({ workspaceId, id: workerId }),
        { signal: controller.signal },
      );
      if (controller.signal.aborted) return;
      // A failed read keeps the last known status and tries again.
      if (response.$status === 'success') setStatus(response);
      timer = window.setTimeout(poll, STATUS_POLL_MS);
    };

    timer = window.setTimeout(poll, STATUS_POLL_MS);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [isFollowing, workerId, workspaceId]);

  useEffect(() => {
    if (!ticket) return undefined;
    const remaining = msUntilExpiry(ticket.expiresAt, Date.now());
    if (remaining == null) return undefined;

    const timer = window.setTimeout(() => setExpired(true), remaining);
    return () => window.clearTimeout(timer);
  }, [ticket]);

  const ready = progress.phase === 'ready';
  useEffect(() => {
    if (ready) onConnected?.();
    // Only the change to ready matters, not a new callback identity.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  return progress;
}
