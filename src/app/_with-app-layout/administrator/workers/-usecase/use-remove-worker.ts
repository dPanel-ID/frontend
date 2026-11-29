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
 * Warns that a running job stops, then has the worker's server remove it.
 * The API refuses the last connected shared worker; the list follows the
 * removal until it ends.
 */
export default function useRemoveWorkerUsecase(params: Params) {
  const { onSuccess } = params;
  const t = useDevetekTranslations('page.adminWorkers');
  const tCommon = useDevetekTranslations('common.actions');
  const [openDialog] = useDialog();
  const [openToaster] = useToaster();

  const handleUsecase = useHandler((row: SharedWorkerRow) => {
    const { executorId, serverHostname, serverId } = row;

    const remove = async () => {
      const response = await ApiAdmin.SharedWorker.$Id.Remove.doPost({
        executorId,
        serverId,
      });
      if (response.$status === 'failed') {
        openToaster({
          variant: 'error',
          title: t('toaster.removeError'),
          message: getApiErrorDetail(response.error),
        });
        return;
      }
      openToaster({
        variant: 'success',
        title: t('toaster.removeStarted', { id: executorId }),
        message: t('toaster.removeStartedMessage'),
      });
      onSuccess();
    };

    openDialog({
      title: t('removeDialog.title', {
        id: executorId,
        server: serverHostname,
      }),
      content: t('removeDialog.message', {
        id: executorId,
        server: serverHostname,
      }),
      variant: 'error',
      actions: [
        { label: tCommon('cancel') },
        { label: t('removeDialog.confirm'), isPrimary: true, onClick: remove },
      ],
    });
  });

  return [handleUsecase] as const;
}
