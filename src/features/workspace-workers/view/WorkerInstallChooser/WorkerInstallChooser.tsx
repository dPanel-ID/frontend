import { useState } from 'react';

import { Link } from '@tanstack/react-router';
import { ArrowRightIcon, ServerIcon, TerminalSquareIcon } from 'lucide-react';

import { useDevetekTranslations } from '@/services/i18n';

import { ApiWorkers } from '@/shared/api';
import { getApiErrorDetail } from '@/shared/libs/api-client/lib/error';
import { Button } from '@/shared/presentation/atoms/ButtonV2';
import { Spinner } from '@/shared/presentation/atoms/Spinner';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/shared/presentation/atoms/Tabs';

import InstallProgressStatus from '../-presentation/InstallProgressStatus';
import WorkerInstallPanel from '../-presentation/WorkerInstallPanel';
import { toServerInstallTicket } from '../../lib/agent-servers';
import type { WorkerInstallTicket } from '../../lib/worker-install';
import useInstallCommandTicket from '../../usecase/use-install-command-ticket';
import useWorkerInstallStatus from '../../usecase/use-worker-install-status';
import type { ServerInstallChoice } from '../ServerInstallForm/ServerInstallForm';
import ServerInstallForm from '../ServerInstallForm/ServerInstallForm';

type InstallPath = 'server' | 'command';

interface ServerRun {
  hostname: string;
  ticket: WorkerInstallTicket;
}

export interface WorkerInstallChooserProps {
  workspaceId: string;
  worker: { id: string; name: string };
  /** A command already issued, for a worker that was just added. */
  initialTicket?: WorkerInstallTicket | null;
  onConnected?: () => void;
}

/**
 * The two ways to install a VM worker: on one of the workspace's servers
 * through its dPanel Agent (nothing to run by hand), or by copying the
 * command to any other Linux machine.
 */
export default function WorkerInstallChooser(props: WorkerInstallChooserProps) {
  const { initialTicket = null, onConnected, worker, workspaceId } = props;
  const t = useDevetekTranslations('widget.workers.install');
  const [path, setPath] = useState<InstallPath>('server');
  const [serverRun, setServerRun] = useState<ServerRun | null>(null);
  const [commandTicket, setCommandTicket] =
    useState<WorkerInstallTicket | null>(initialTicket);

  return (
    <div className="flex flex-col gap-4">
      <Tabs value={path} onValueChange={(next) => setPath(next as InstallPath)}>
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
          <ServerPath
            workspaceId={workspaceId}
            worker={worker}
            run={serverRun}
            onRun={setServerRun}
            onConnected={onConnected}
          />
        </TabsContent>
        <TabsContent value="command" className="mt-4">
          <CommandPath
            workspaceId={workspaceId}
            worker={worker}
            ticket={commandTicket}
            onTicket={setCommandTicket}
            onConnected={onConnected}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}

interface ServerPathProps {
  workspaceId: string;
  worker: { id: string; name: string };
  run: ServerRun | null;
  onRun: (run: ServerRun | null) => void;
  onConnected?: () => void;
}

/** Pick a server and follow the install its agent runs. */
function ServerPath(props: ServerPathProps) {
  const { onConnected, onRun, run, worker, workspaceId } = props;
  const t = useDevetekTranslations('widget.workers.install');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (choice: ServerInstallChoice) => {
    setSubmitting(true);
    setError(null);
    const response = await ApiWorkers.$Id.InstallOnServer.doPost({
      workspaceId,
      id: worker.id,
      serverId: choice.server.id,
      slots: choice.slots,
    });
    setSubmitting(false);
    if (response.$status === 'failed') {
      setError(getApiErrorDetail(response.error) || t('server.failed'));
      return;
    }
    onRun({
      hostname: choice.server.hostname,
      ticket: toServerInstallTicket(response),
    });
  };

  if (run) {
    return (
      <ServerRunStatus
        workspaceId={workspaceId}
        worker={worker}
        run={run}
        onRetry={() => onRun(null)}
        onConnected={onConnected}
      />
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <ServerInstallForm
        workspaceId={workspaceId}
        submitting={submitting}
        onSubmit={(choice) => void handleSubmit(choice)}
      />
      {error && (
        <p className="text-sm text-red-600 dark:text-red-400" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

interface ServerRunStatusProps {
  workspaceId: string;
  worker: { id: string; name: string };
  run: ServerRun;
  onRetry: () => void;
  onConnected?: () => void;
}

function ServerRunStatus(props: ServerRunStatusProps) {
  const { onConnected, onRetry, run, worker, workspaceId } = props;
  const t = useDevetekTranslations('widget.workers.install');
  const progress = useWorkerInstallStatus({
    workspaceId,
    workerId: worker.id,
    ticket: run.ticket,
    onConnected,
  });
  const ended = progress.phase === 'failed' || progress.phase === 'expired';

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm leading-relaxed text-muted-foreground">
        {t('server.running', { server: run.hostname })}
      </p>
      <InstallProgressStatus
        name={worker.name}
        progress={progress}
        mode="server"
      />
      {ended && (
        <Button buttonStyle="outline" className="self-start" onClick={onRetry}>
          {t('server.retry')}
        </Button>
      )}
      <GuideLink />
    </div>
  );
}

interface CommandPathProps {
  workspaceId: string;
  worker: { id: string; name: string };
  ticket: WorkerInstallTicket | null;
  onTicket: (ticket: WorkerInstallTicket) => void;
  onConnected?: () => void;
}

/** The copy-the-command install, for a machine without the dPanel Agent. */
function CommandPath(props: CommandPathProps) {
  const { onConnected, onTicket, ticket, worker, workspaceId } = props;
  const { error } = useInstallCommandTicket({
    workspaceId,
    workerId: worker.id,
    ticket,
    onTicket,
  });
  const progress = useWorkerInstallStatus({
    workspaceId,
    workerId: worker.id,
    ticket,
    onConnected,
  });

  if (ticket) {
    return (
      <WorkerInstallPanel
        name={worker.name}
        ticket={ticket}
        progress={progress}
      />
    );
  }
  if (error) {
    return (
      <p className="text-sm text-red-600 dark:text-red-400" role="alert">
        {error}
      </p>
    );
  }
  return (
    <div className="flex justify-center py-6">
      <Spinner />
    </div>
  );
}

function GuideLink() {
  const t = useDevetekTranslations('widget.workers.install');
  return (
    <Link
      to="/docs/$section/$page"
      params={{ section: 'workers', page: 'vm' }}
      className="inline-flex items-center gap-1.5 self-start text-xs font-semibold text-primary underline-offset-2 hover:underline"
    >
      {t('guide')}
      <ArrowRightIcon className="size-3.5" aria-hidden />
    </Link>
  );
}
