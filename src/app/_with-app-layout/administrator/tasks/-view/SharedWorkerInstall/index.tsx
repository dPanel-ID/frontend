import type { FormEvent } from 'react';
import { useEffect, useId, useState } from 'react';

import { ChevronDownIcon, TerminalSquareIcon } from 'lucide-react';

import { useDevetekTranslations } from '@/services/i18n';
import { useToaster } from '@/services/toaster';

import {
  WorkerInstallPanel,
  msUntilExpiry,
  toWorkerInstallTicket,
  workerInstallProgress,
} from '@/features/workspace-workers';
import type { WorkerInstallTicket } from '@/features/workspace-workers';

import { ApiAdmin } from '@/shared/api';
import type { DTOs } from '@/shared/api';
import { apiDoGet } from '@/shared/libs/api-client';
import { getApiErrorDetail } from '@/shared/libs/api-client/lib/error';
import { Button } from '@/shared/presentation/atoms/ButtonV2';
import { Input } from '@/shared/presentation/atoms/Input';
import { Spinner } from '@/shared/presentation/atoms/Spinner';

const EXECUTOR_ID_PATTERN = /^[a-z0-9][a-z0-9-]{1,62}$/;
const STATUS_POLL_MS = 4000;

/**
 * Installs one of dPanel's shared workers on a machine: an administrator
 * names it (for example worker-01), gets the one-line command and follows
 * the install until the worker connects. The command hands the machine the
 * platform executor token, so it is for dPanel's own servers only.
 */
export default function SharedWorkerInstall() {
  const t = useDevetekTranslations('page.adminTasks.sharedWorker');
  const [openToaster] = useToaster();
  const inputId = useId();
  const [executorId, setExecutorId] = useState('');
  const [isRequesting, setIsRequesting] = useState(false);
  const [ticket, setTicket] = useState<{
    executorId: string;
    install: WorkerInstallTicket;
  } | null>(null);
  const [status, setStatus] = useState<DTOs.WorkerInstallStatusV1>();
  const [expired, setExpired] = useState(false);

  const valid = EXECUTOR_ID_PATTERN.test(executorId);
  const progress = workerInstallProgress(status, expired);
  const following =
    ticket != null &&
    (progress.phase === 'waiting' ||
      progress.phase === 'started' ||
      progress.phase === 'installing');

  useEffect(() => {
    if (!following) return undefined;
    const controller = new AbortController();
    let timer: number | undefined;
    const poll = async () => {
      const response = await apiDoGet<DTOs.WorkerInstallStatusV1>(
        ApiAdmin.SharedWorker.InstallStatus.recipe({
          executorId: ticket.executorId,
        }),
        { signal: controller.signal },
      );
      if (controller.signal.aborted) return;
      if (response.$status === 'success') setStatus(response);
      timer = window.setTimeout(poll, STATUS_POLL_MS);
    };
    timer = window.setTimeout(poll, STATUS_POLL_MS);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [following, ticket]);

  useEffect(() => {
    if (!ticket) return undefined;
    const remaining = msUntilExpiry(ticket.install.expiresAt, Date.now());
    if (remaining == null) return undefined;
    const timer = window.setTimeout(() => setExpired(true), remaining);
    return () => window.clearTimeout(timer);
  }, [ticket]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!valid || isRequesting) return;
    setIsRequesting(true);
    const response = await ApiAdmin.SharedWorker.InstallCommand.doPost({
      executorId,
    });
    setIsRequesting(false);
    if (response.$status === 'failed') {
      openToaster({
        variant: 'error',
        title: t('failed'),
        message: getApiErrorDetail(response.error),
      });
      return;
    }
    const install = toWorkerInstallTicket(response);
    if (!install) {
      openToaster({ variant: 'error', message: t('failed') });
      return;
    }
    setStatus(undefined);
    setExpired(false);
    setTicket({ executorId, install });
  };

  return (
    <details className="group rounded-2xl border bg-card">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-2xl p-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 [&::-webkit-details-marker]:hidden">
        <span className="flex items-center gap-2 text-base font-bold">
          <TerminalSquareIcon className="size-5" aria-hidden />
          {t('title')}
        </span>
        <ChevronDownIcon className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
      </summary>
      <div className="flex flex-col gap-4 border-t p-5">
        <p className="text-sm leading-relaxed text-muted-foreground">
          {t('description')}
        </p>
        <form
          onSubmit={(event) => void handleSubmit(event)}
          className="flex flex-col gap-2 sm:flex-row sm:items-end"
        >
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <label htmlFor={inputId} className="text-sm font-semibold">
              {t('executorId')}
            </label>
            <Input
              id={inputId}
              value={executorId}
              placeholder="worker-01"
              autoCapitalize="none"
              spellCheck={false}
              className="font-mono"
              maxLength={63}
              onChange={(event) =>
                setExecutorId(event.target.value.trim().toLowerCase())
              }
            />
          </div>
          <Button type="submit" disabled={!valid || isRequesting}>
            {isRequesting ? <Spinner className="size-4" /> : t('get')}
          </Button>
        </form>
        {ticket && (
          <WorkerInstallPanel
            name={ticket.executorId}
            ticket={ticket.install}
            progress={progress}
          />
        )}
      </div>
    </details>
  );
}
