import { Link } from '@tanstack/react-router';
import { ArrowRightIcon, ChevronDownIcon, ClockIcon } from 'lucide-react';

import { useDevetekLocale, useDevetekTranslations } from '@/services/i18n';

import type {
  WorkerInstallProgress,
  WorkerInstallTicket,
} from '../../lib/worker-install';

import CopyBlock from './CopyBlock';
import InstallProgressStatus from './InstallProgressStatus';

interface WorkerInstallPanelProps {
  name: string;
  ticket: WorkerInstallTicket;
  progress: WorkerInstallProgress;
}

/**
 * The one command that installs a VM worker, its root and wget forms, and
 * how far the install got, live, until the worker connects.
 */
export default function WorkerInstallPanel(props: WorkerInstallPanelProps) {
  const { name, progress, ticket } = props;
  const t = useDevetekTranslations('widget.workers.install');
  const locale = useDevetekLocale();
  const { phase } = progress;

  const expiresAt = ticket.expiresAt
    ? ticket.expiresAt.toLocaleTimeString(locale, {
        hour: '2-digit',
        minute: '2-digit',
      })
    : null;

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm leading-relaxed text-muted-foreground">
        {t('intro')}
      </p>

      {phase !== 'expired' && phase !== 'ready' && (
        <>
          <CopyBlock label={t('runAsRoot')} value={ticket.command} />
          {(ticket.rootCommand || ticket.wgetCommand) && (
            <details className="group rounded-lg border bg-background/40">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-lg px-3 py-2 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 [&::-webkit-details-marker]:hidden">
                {t('variants.summary')}
                <ChevronDownIcon className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
              </summary>
              <div className="flex flex-col gap-3 border-t px-3 py-3">
                {ticket.rootCommand && (
                  <CopyBlock
                    label={t('variants.root')}
                    value={ticket.rootCommand}
                  />
                )}
                {ticket.wgetCommand && (
                  <CopyBlock
                    label={t('variants.wget')}
                    value={ticket.wgetCommand}
                  />
                )}
              </div>
            </details>
          )}
          <p className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
            <ClockIcon className="mt-0.5 size-3.5 shrink-0" aria-hidden />
            {expiresAt ? t('expiry', { time: expiresAt }) : t('expiryNoTime')}
          </p>
          <p className="text-xs leading-relaxed text-muted-foreground">
            {t.rich('slots', {
              code: (chunks) => (
                <code className="rounded bg-border/50 px-1 py-0.5 font-mono">
                  {chunks}
                </code>
              ),
            })}
          </p>
        </>
      )}

      <InstallProgressStatus name={name} progress={progress} mode="command" />

      <Link
        to="/docs/$section/$page"
        params={{ section: 'workers', page: 'vm' }}
        className="inline-flex items-center gap-1.5 self-start text-xs font-semibold text-primary underline-offset-2 hover:underline"
      >
        {t('guide')}
        <ArrowRightIcon className="size-3.5" aria-hidden />
      </Link>
    </div>
  );
}
