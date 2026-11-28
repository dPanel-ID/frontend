import { useEffect, useState } from 'react';

import { useDevetekTranslations } from '@/services/i18n';
import { useModalEmit } from '@/services/modal/model/event';
import { ModalLayoutGeneral } from '@/services/modal/ui/presentation';

import { ApiWorkers } from '@/shared/api';
import { getApiErrorDetail } from '@/shared/libs/api-client/lib/error';
import { Button } from '@/shared/presentation/atoms/ButtonV2';
import { Spinner } from '@/shared/presentation/atoms/Spinner';

import WorkerInstallPanel from '../-presentation/WorkerInstallPanel';
import { toWorkerInstallTicket } from '../../lib/worker-install';
import type { WorkerInstallTicket } from '../../lib/worker-install';
import type { WorkerRow } from '../../rules/types';
import useWorkerInstallStatus from '../../usecase/use-worker-install-status';

export interface WorkerInstallModalProps {
  workspaceId: string;
  worker: WorkerRow;
  onConnected?: () => void;
}

/**
 * A new install command for a VM worker that is already registered: to
 * install it on a new machine, reinstall it, or upgrade by hand. It follows
 * the install until the worker connects.
 */
export default function WorkerInstallModal(props: WorkerInstallModalProps) {
  const { onConnected, worker, workspaceId } = props;
  const t = useDevetekTranslations('widget.workers.install');
  const emitModal = useModalEmit();

  const [ticket, setTicket] = useState<WorkerInstallTicket | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    void (async () => {
      const response = await ApiWorkers.$Id.InstallCommand.doPost({
        workspaceId,
        id: worker.id,
      });
      if (controller.signal.aborted) return;
      if (response.$status === 'failed') {
        setError(getApiErrorDetail(response.error) || t('failed'));
        return;
      }
      const next = toWorkerInstallTicket(response);
      if (!next) setError(t('failed'));
      setTicket(next);
    })();
    return () => {
      controller.abort();
    };
  }, [t, worker.id, workspaceId]);

  const progress = useWorkerInstallStatus({
    workspaceId,
    workerId: worker.id,
    ticket,
    onConnected,
  });

  return (
    <ModalLayoutGeneral maxWidth="640px">
      <ModalLayoutGeneral.Title
        canClickClose
        title={t('modalTitle', { name: worker.name })}
        description={t('modalDescription')}
      />
      <ModalLayoutGeneral.Content>
        {ticket ? (
          <WorkerInstallPanel
            name={worker.name}
            ticket={ticket}
            progress={progress}
          />
        ) : error ? (
          <p className="text-sm text-red-600 dark:text-red-400" role="alert">
            {error}
          </p>
        ) : (
          <div className="flex justify-center py-6">
            <Spinner />
          </div>
        )}

        <div className="mt-5 flex justify-end">
          <Button onClick={() => emitModal('%%modal/close', null)}>
            {t('close')}
          </Button>
        </div>
      </ModalLayoutGeneral.Content>
    </ModalLayoutGeneral>
  );
}
