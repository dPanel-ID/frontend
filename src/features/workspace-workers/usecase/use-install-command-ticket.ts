import { useEffect, useState } from 'react';

import { useDevetekTranslations } from '@/services/i18n';

import { ApiWorkers } from '@/shared/api';
import { getApiErrorDetail } from '@/shared/libs/api-client/lib/error';

import { toWorkerInstallTicket } from '../lib/worker-install';
import type { WorkerInstallTicket } from '../lib/worker-install';

interface Params {
  workspaceId: string;
  workerId: string;
  /** A command already issued (for a worker just added); none asks again. */
  ticket: WorkerInstallTicket | null;
  onTicket: (ticket: WorkerInstallTicket) => void;
}

/**
 * Gets a new install command for a VM worker when there is none yet. It is
 * asked for only when the copy-the-command path is shown.
 */
export default function useInstallCommandTicket(params: Params) {
  const { onTicket, ticket, workerId, workspaceId } = params;
  const t = useDevetekTranslations('widget.workers.install');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (ticket) return undefined;
    const controller = new AbortController();
    void (async () => {
      const response = await ApiWorkers.$Id.InstallCommand.doPost({
        workspaceId,
        id: workerId,
      });
      if (controller.signal.aborted) return;
      if (response.$status === 'failed') {
        setError(getApiErrorDetail(response.error) || t('failed'));
        return;
      }
      const next = toWorkerInstallTicket(response);
      if (next) onTicket(next);
      else setError(t('failed'));
    })();
    return () => {
      controller.abort();
    };
    // A new callback identity must not issue another code.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [t, ticket, workerId, workspaceId]);

  return { error };
}
