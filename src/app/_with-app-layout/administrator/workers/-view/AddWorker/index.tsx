import { useState } from 'react';

import { PlusIcon, RefreshCwIcon } from 'lucide-react';

import { useDevetekLocale, useDevetekTranslations } from '@/services/i18n';
import { useToaster } from '@/services/toaster';

import { ApiAdmin } from '@/shared/api';
import { apiDoGet } from '@/shared/libs/api-client';
import { getApiErrorDetail } from '@/shared/libs/api-client/lib/error';
import { getDistanceFromNow } from '@/shared/libs/browser/date';
import { Button } from '@/shared/presentation/atoms/ButtonV2';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/shared/presentation/atoms/Dialog';
import { Spinner } from '@/shared/presentation/atoms/Spinner';

import { useAdminWorkersDataModel } from '../../-model/workers-data';
import { SharedWorkerInstallForm } from '../../../-view/SharedWorkerInstall';

/**
 * The page's toolbar: when the servers were checked, check them again, and
 * Add worker, which opens the same install flow as the Tasks page.
 */
export default function Toolbar() {
  const t = useDevetekTranslations('page.adminWorkers');
  const locale = useDevetekLocale();
  const [openToaster] = useToaster();
  const refresh = useAdminWorkersDataModel((s) => s.refresh);
  const checkedAt = useAdminWorkersDataModel((s) =>
    s.pool.$status === 'success' ? s.pool.checkedAt : null,
  );
  const [checking, setChecking] = useState(false);
  const [adding, setAdding] = useState(false);

  const checkAgain = async () => {
    setChecking(true);
    const response = await apiDoGet(
      ApiAdmin.SharedWorker.Find.recipe({ refresh: true }),
    );
    setChecking(false);
    if (response.$status === 'failed') {
      openToaster({
        variant: 'error',
        title: t('toaster.refreshError'),
        message: getApiErrorDetail(response.error),
      });
      return;
    }
    refresh();
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <p className="text-xs text-muted-foreground">
        {checkedAt
          ? t('toolbar.checkedAt', {
              time: getDistanceFromNow(new Date(checkedAt), locale),
            })
          : ''}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button
          buttonStyle="outline"
          buttonColor="secondary"
          size="sm"
          disabled={checking}
          onClick={() => void checkAgain()}
        >
          {checking ? <Spinner className="size-4" /> : <RefreshCwIcon />}
          {t('toolbar.refresh')}
        </Button>
        <Button size="sm" onClick={() => setAdding(true)}>
          <PlusIcon />
          {t('toolbar.add')}
        </Button>
      </div>
      <Dialog open={adding} onOpenChange={setAdding}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{t('addDialog.title')}</DialogTitle>
          </DialogHeader>
          <SharedWorkerInstallForm onStarted={refresh} />
        </DialogContent>
      </Dialog>
    </div>
  );
}
