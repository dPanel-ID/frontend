import { useDevetekTranslations } from '@/services/i18n';
import { useModalEmit } from '@/services/modal/model/event';
import { ModalLayoutGeneral } from '@/services/modal/ui/presentation';

import { Button } from '@/shared/presentation/atoms/ButtonV2';

import type { WorkerRow } from '../../rules/types';
import WorkerInstallChooser from '../WorkerInstallChooser/WorkerInstallChooser';

export interface WorkerInstallModalProps {
  workspaceId: string;
  worker: WorkerRow;
  onConnected?: () => void;
}

/**
 * Installs a VM worker that is already registered: on one of the
 * workspace's servers through its dPanel Agent, or with a new command for
 * any other machine. It also reinstalls it. It follows the install until
 * the worker connects.
 */
export default function WorkerInstallModal(props: WorkerInstallModalProps) {
  const { onConnected, worker, workspaceId } = props;
  const t = useDevetekTranslations('widget.workers.install');
  const emitModal = useModalEmit();

  return (
    <ModalLayoutGeneral maxWidth="640px">
      <ModalLayoutGeneral.Title
        canClickClose
        title={t('modalTitle', { name: worker.name })}
        description={t('modalDescription')}
      />
      <ModalLayoutGeneral.Content>
        <WorkerInstallChooser
          workspaceId={workspaceId}
          worker={worker}
          onConnected={onConnected}
        />

        <div className="mt-5 flex justify-end">
          <Button onClick={() => emitModal('%%modal/close', null)}>
            {t('close')}
          </Button>
        </div>
      </ModalLayoutGeneral.Content>
    </ModalLayoutGeneral>
  );
}
