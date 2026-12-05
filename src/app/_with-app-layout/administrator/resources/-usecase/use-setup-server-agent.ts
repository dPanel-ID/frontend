import { useDialog } from '@/services/dialog';
import { useDevetekTranslations } from '@/services/i18n';
import { useToaster } from '@/services/toaster';

import { ApiAdmin } from '@/shared/api';
import { jobIdOf } from '@/shared/api/admin.server.$id.setup';
import { getApiErrorDetail } from '@/shared/libs/api-client/lib/error';
import useHandler from '@/shared/libs/react-hooks/useHandler';

interface Params {
  onSuccess: () => void;
}

export interface SetupAgentTarget {
  id: string;
  hostname: string;
}

/**
 * Confirms, then has dPanel reinstall a server's agent and refresh its
 * telemetry token, in any workspace. The API refuses a server it cannot set
 * up, and its message is shown as worded.
 */
export default function useSetupServerAgentUsecase(params: Params) {
  const { onSuccess } = params;
  const t = useDevetekTranslations('page.adminResources.setupAgent');
  const tCommon = useDevetekTranslations('common.actions');
  const [openDialog] = useDialog();
  const [openToaster] = useToaster();

  const handleUsecase = useHandler((target: SetupAgentTarget) => {
    const { hostname, id } = target;

    const setup = async () => {
      const response = await ApiAdmin.Server.$Id.Setup.doPost({
        serverId: id,
      });
      if (response.$status === 'failed') {
        openToaster({
          variant: 'error',
          title: t('toaster.error', { server: hostname }),
          message: getApiErrorDetail(response.error),
        });
        return;
      }
      const jobId = jobIdOf(response);
      openToaster({
        variant: 'success',
        title: t('toaster.success', { server: hostname }),
        message: jobId
          ? t('toaster.job', { id: jobId })
          : t('toaster.noJob'),
      });
      onSuccess();
    };

    openDialog({
      title: t('dialog.title', { server: hostname }),
      content: t('dialog.message', { server: hostname, id }),
      variant: 'warning',
      actions: [
        { label: tCommon('cancel') },
        {
          label: t('dialog.confirm'),
          isPrimary: true,
          onClick: setup,
        },
      ],
    });
  });

  return [handleUsecase] as const;
}
