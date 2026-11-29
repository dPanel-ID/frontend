import { useDialog } from '@/services/dialog';
import { useDevetekTranslations } from '@/services/i18n';
import { useToaster } from '@/services/toaster';

import { ApiAdmin } from '@/shared/api';
import { getApiErrorDetail } from '@/shared/libs/api-client/lib/error';
import useHandler from '@/shared/libs/react-hooks/useHandler';

import type { SharedWorkerRow } from '../-lib/describe-shared-worker';

interface Params {
  onSuccess: () => void;
}

/**
 * Confirms, then restarts a shared worker's unit through its server's agent.
 * The API refuses an offline or old agent, or a worker not on that server,
 * and its message is shown as worded.
 */
export default function useRestartWorkerUsecase(params: Params) {
  const { onSuccess } = params;
  const t = useDevetekTranslations('page.adminWorkers');
  const tCommon = useDevetekTranslations('common.actions');
  const [openDialog] = useDialog();
  const [openToaster] = useToaster();

  const handleUsecase = useHandler((row: SharedWorkerRow) => {
    const { executorId, serverHostname, serverId } = row;

    const restart = async () => {
      const response = await ApiAdmin.SharedWorker.$Id.Restart.doPost({
        executorId,
        serverId,
      });
      if (response.$status === 'failed') {
        openToaster({
          variant: 'error',
          title: t('toaster.restartError'),
          message: getApiErrorDetail(response.error),
        });
        return;
      }
      openToaster({
        variant: 'success',
        title: t('toaster.restartSuccess', { id: executorId }),
        message: t('toaster.restartState', {
          state: response.state || '?',
        }),
      });
      onSuccess();
    };

    openDialog({
      title: t('restartDialog.title', { id: executorId }),
      content: t('restartDialog.message', {
        id: executorId,
        server: serverHostname,
      }),
      variant: 'warning',
      actions: [
        { label: tCommon('cancel') },
        {
          label: t('restartDialog.confirm'),
          isPrimary: true,
          onClick: restart,
        },
      ],
    });
  });

  return [handleUsecase] as const;
}
