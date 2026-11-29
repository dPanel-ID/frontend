import { useEffect, useId, useState } from 'react';

import { useDevetekTranslations } from '@/services/i18n';
import { useToaster } from '@/services/toaster';

import {
  InstallProgressStatus,
  toServerInstallTicket,
} from '@/features/workspace-workers';

import { ApiAdmin } from '@/shared/api';
import { getApiErrorDetail } from '@/shared/libs/api-client/lib/error';
import { Button } from '@/shared/presentation/atoms/ButtonV2';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/presentation/atoms/Dialog';
import { Input } from '@/shared/presentation/atoms/Input';
import { Spinner } from '@/shared/presentation/atoms/Spinner';

import type { SharedWorkerRow } from '../../-lib/describe-shared-worker';
import { useSharedInstallFollow } from '../../../-view/SharedWorkerInstall';

interface UpgradeDialogProps {
  /** The worker to upgrade; null keeps the dialog closed. */
  row: SharedWorkerRow | null;
  onClose: () => void;
  /** Called once the install started. */
  onStarted: () => void;
}

/** Slots as typed: empty keeps the installer's default; 0 is invalid. */
function parseSlots(value: string): number | null {
  if (!value.trim()) return null;
  const slots = Number(value);
  return Number.isInteger(slots) && slots >= 1 && slots <= 16 ? slots : 0;
}

/**
 * Confirms an upgrade, then reruns Install on server for the same worker
 * and server and follows it until the worker connects again, like the
 * install dialog does.
 */
export default function UpgradeDialog(props: UpgradeDialogProps) {
  const { onClose, onStarted, row } = props;
  const t = useDevetekTranslations('page.adminWorkers');
  const tCommon = useDevetekTranslations('common.actions');
  const [openToaster] = useToaster();
  const slotsId = useId();
  const [slots, setSlots] = useState('');
  const [requesting, setRequesting] = useState(false);
  const { ticket, setTicket, progress } = useSharedInstallFollow();

  // Each opening starts from the confirmation.
  useEffect(() => {
    if (row) {
      setSlots('');
      setTicket(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [row]);

  const parsed = parseSlots(slots);
  const name = row?.executorId ?? '';
  const server = row?.serverHostname ?? '';

  const upgrade = async () => {
    if (!row || requesting || parsed === 0) return;
    setRequesting(true);
    const response = await ApiAdmin.SharedWorker.InstallOnServer.doPost({
      executorId: row.executorId,
      serverId: row.serverId,
      slots: parsed ?? undefined,
    });
    setRequesting(false);
    if (response.$status === 'failed') {
      openToaster({
        variant: 'error',
        title: t('toaster.upgradeError'),
        message: getApiErrorDetail(response.error),
      });
      return;
    }
    setTicket({
      executorId: row.executorId,
      install: toServerInstallTicket(response),
      server,
    });
    onStarted();
  };

  return (
    <Dialog
      open={row != null}
      onOpenChange={(open) => {
        if (!open && !requesting) onClose();
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {t('upgradeDialog.title', { id: name, server })}
          </DialogTitle>
          <DialogDescription>
            {ticket
              ? t('upgradeDialog.running', { id: name, server })
              : t('upgradeDialog.message', { id: name, server })}
          </DialogDescription>
        </DialogHeader>

        {ticket ? (
          <InstallProgressStatus
            name={name}
            progress={progress}
            mode="server"
          />
        ) : (
          <div className="flex flex-col gap-1.5">
            <label htmlFor={slotsId} className="text-sm font-semibold">
              {t('upgradeDialog.slots')}
            </label>
            <Input
              id={slotsId}
              inputMode="numeric"
              value={slots}
              placeholder="-"
              className="w-28 font-mono"
              onChange={(event) =>
                setSlots(event.target.value.replace(/\D/g, '').slice(0, 2))
              }
            />
            <p className="text-xs leading-relaxed text-muted-foreground">
              {t('upgradeDialog.slotsHint')}
            </p>
          </div>
        )}

        <DialogFooter>
          {ticket ? (
            <Button onClick={onClose}>{t('upgradeDialog.close')}</Button>
          ) : (
            <>
              <Button
                buttonStyle="outline"
                disabled={requesting}
                onClick={onClose}
              >
                {tCommon('cancel')}
              </Button>
              <Button
                disabled={requesting || parsed === 0}
                onClick={() => void upgrade()}
              >
                {requesting ? (
                  <Spinner className="size-4" />
                ) : (
                  t('upgradeDialog.confirm')
                )}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
