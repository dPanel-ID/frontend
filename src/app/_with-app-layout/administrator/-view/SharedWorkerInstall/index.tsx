import type { FormEvent } from 'react';
import { useEffect, useId, useState } from 'react';

import { ChevronDownIcon, ServerIcon, TerminalSquareIcon } from 'lucide-react';

import { useDevetekTranslations } from '@/services/i18n';
import { useToaster } from '@/services/toaster';

import {
  InstallProgressStatus,
  ServerInstallForm,
  WorkerInstallPanel,
  msUntilExpiry,
  toServerInstallTicket,
  toWorkerInstallTicket,
  workerInstallProgress,
} from '@/features/workspace-workers';
import type {
  ServerInstallChoice,
  WorkerInstallTicket,
} from '@/features/workspace-workers';

import { ApiAdmin } from '@/shared/api';
import type { DTOs } from '@/shared/api';
import { apiDoGet } from '@/shared/libs/api-client';
import { getApiErrorDetail } from '@/shared/libs/api-client/lib/error';
import { Button } from '@/shared/presentation/atoms/ButtonV2';
import { Input } from '@/shared/presentation/atoms/Input';
import { Spinner } from '@/shared/presentation/atoms/Spinner';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/shared/presentation/atoms/Tabs';

const EXECUTOR_ID_PATTERN = /^[a-z0-9][a-z0-9-]{1,62}$/;
const STATUS_POLL_MS = 4000;

type InstallPath = 'server' | 'command';

/** A started install of one shared worker that the page follows. */
export interface SharedInstallFollow {
  executorId: string;
  install: WorkerInstallTicket;
  /** The server whose agent runs it; empty for a copied command. */
  server: string;
}

/**
 * Follows one shared worker install until its worker connects, it stops or
 * its code expires, by polling the admin install status.
 */
export function useSharedInstallFollow() {
  const [ticket, setTicketState] = useState<SharedInstallFollow | null>(null);
  const [status, setStatus] = useState<DTOs.WorkerInstallStatusV1>();
  const [expired, setExpired] = useState(false);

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

  const setTicket = (next: SharedInstallFollow | null) => {
    setStatus(undefined);
    setExpired(false);
    setTicketState(next);
  };

  return { ticket, setTicket, progress, following };
}

interface SharedWorkerInstallFormProps {
  /** Called when an install starts, for example to refresh a list. */
  onStarted?: () => void;
}

/**
 * Installs one of dPanel's shared workers: an administrator names it (for
 * example worker-01) and either picks one of the selected workspace's
 * servers, whose dPanel Agent runs the installer, or gets the one-line
 * command for a machine without the agent. It follows the install until the
 * worker connects. The install hands the machine the platform executor
 * token, so it is for dPanel's own servers only.
 */
export function SharedWorkerInstallForm(props: SharedWorkerInstallFormProps) {
  const { onStarted } = props;
  const t = useDevetekTranslations('page.adminTasks.sharedWorker');
  const [openToaster] = useToaster();
  const inputId = useId();
  const [executorId, setExecutorId] = useState('');
  const [isRequesting, setIsRequesting] = useState(false);
  const [path, setPath] = useState<InstallPath>('server');
  const { ticket, setTicket, progress } = useSharedInstallFollow();

  const valid = EXECUTOR_ID_PATTERN.test(executorId);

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
    setTicket({ executorId, install, server: '' });
    onStarted?.();
  };

  const handleServerInstall = async (choice: ServerInstallChoice) => {
    if (!valid || isRequesting) return;
    setIsRequesting(true);
    const response = await ApiAdmin.SharedWorker.InstallOnServer.doPost({
      executorId,
      serverId: choice.server.id,
      slots: choice.slots,
    });
    setIsRequesting(false);
    if (response.$status === 'failed') {
      openToaster({
        variant: 'error',
        title: t('serverFailed'),
        message: getApiErrorDetail(response.error),
      });
      return;
    }
    setTicket({
      executorId,
      install: toServerInstallTicket(response),
      server: choice.server.hostname,
    });
    onStarted?.();
  };

  const executorField = (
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
  );

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm leading-relaxed text-muted-foreground">
        {t('description')}
      </p>
      {ticket ? (
        <div className="flex flex-col gap-4">
          {ticket.server ? (
            <>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {t('serverRunning', {
                  name: ticket.executorId,
                  server: ticket.server,
                })}
              </p>
              <InstallProgressStatus
                name={ticket.executorId}
                progress={progress}
                mode="server"
              />
            </>
          ) : (
            <WorkerInstallPanel
              name={ticket.executorId}
              ticket={ticket.install}
              progress={progress}
            />
          )}
          <Button
            buttonStyle="outline"
            className="self-start"
            onClick={() => setTicket(null)}
          >
            {t('another')}
          </Button>
        </div>
      ) : (
        <Tabs
          value={path}
          onValueChange={(next) => setPath(next as InstallPath)}
        >
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="server" className="gap-1.5">
              <ServerIcon className="size-4" aria-hidden />
              {t('tabs.server')}
            </TabsTrigger>
            <TabsTrigger value="command" className="gap-1.5">
              <TerminalSquareIcon className="size-4" aria-hidden />
              {t('tabs.command')}
            </TabsTrigger>
          </TabsList>
          <TabsContent value="server" className="mt-4">
            <ServerInstallForm
              ready={valid}
              submitting={isRequesting}
              onSubmit={(choice) => void handleServerInstall(choice)}
            >
              {executorField}
              <p className="text-xs leading-relaxed text-muted-foreground">
                {t('serverScope')}
              </p>
            </ServerInstallForm>
          </TabsContent>
          <TabsContent value="command" className="mt-4">
            <form
              onSubmit={(event) => void handleSubmit(event)}
              className="flex flex-col gap-2 sm:flex-row sm:items-end"
            >
              {executorField}
              <Button type="submit" disabled={!valid || isRequesting}>
                {isRequesting ? <Spinner className="size-4" /> : t('get')}
              </Button>
            </form>
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}

/** The install form folded into a card, as the Tasks page shows it. */
export default function SharedWorkerInstall() {
  const t = useDevetekTranslations('page.adminTasks.sharedWorker');

  return (
    <details className="group rounded-2xl border bg-card">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-2xl p-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 [&::-webkit-details-marker]:hidden">
        <span className="flex items-center gap-2 text-base font-bold">
          <TerminalSquareIcon className="size-5" aria-hidden />
          {t('title')}
        </span>
        <ChevronDownIcon className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
      </summary>
      <div className="border-t p-5">
        <SharedWorkerInstallForm />
      </div>
    </details>
  );
}
