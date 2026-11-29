import { useState } from 'react';

import { Link } from '@tanstack/react-router';

import { useDevetekLocale, useDevetekTranslations } from '@/services/i18n';

import { getApiErrorDetail } from '@/shared/libs/api-client/lib/error';
import type { ResponseError } from '@/shared/libs/api-client/rules/types';
import { getDistanceFromNow } from '@/shared/libs/browser/date';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/presentation/atoms/Table';
import { StatusPill } from '@/shared/presentation/molecules/StatusPill';
import { FailedState } from '@/widgets/failed-state';
import { buildResponseView } from '@/widgets/response-view-builder';

import { SHARED_WORKER_STATUS_TONES } from '../../-lib/describe-shared-worker';
import type { SharedWorkerRow } from '../../-lib/describe-shared-worker';
import { useAdminWorkersDataModel } from '../../-model/workers-data';
import useRemoveWorkerUsecase from '../../-usecase/use-remove-worker';
import useRestartWorkerUsecase from '../../-usecase/use-restart-worker';
import UpgradeDialog from '../UpgradeDialog';

import { WorkerActions } from './WorkerActions';
import type { WorkerActionHandlers } from './WorkerActions';

function Loading() {
  return <div className="h-40 animate-pulse rounded-2xl border bg-card" />;
}

function Failed(props: ResponseError) {
  const refresh = useAdminWorkersDataModel((s) => s.refresh);

  return (
    <div className="rounded-2xl border bg-card p-4">
      <FailedState.WallCentered.Retryable
        errorPayload={getApiErrorDetail(props.error)}
        onClickRetry={() => refresh()}
      />
    </div>
  );
}

/** Every shared worker the platform knows, one row per worker and server. */
export default buildResponseView({
  useResponse: () => useAdminWorkersDataModel((s) => s.pool),
  fallbackError: Failed,
  fallbackLoading: Loading,
  render: function Render(props) {
    const refresh = useAdminWorkersDataModel((s) => s.refresh);
    const [restart] = useRestartWorkerUsecase({ onSuccess: refresh });
    const [remove] = useRemoveWorkerUsecase({ onSuccess: refresh });
    const [upgrading, setUpgrading] = useState<SharedWorkerRow | null>(null);

    return (
      <>
        <WorkerTable
          rows={props.rows}
          truncated={props.truncated}
          onRestart={restart}
          onRemove={remove}
          onUpgrade={setUpgrading}
        />
        <UpgradeDialog
          key={upgrading?.key ?? 'closed'}
          row={upgrading}
          onClose={() => setUpgrading(null)}
          onStarted={refresh}
        />
      </>
    );
  },
});

interface WorkerTableProps extends Partial<WorkerActionHandlers> {
  rows: SharedWorkerRow[];
  truncated: boolean;
}

/** The worker table itself, without the data model (tests render it). */
export function WorkerTable(props: WorkerTableProps) {
  const { rows, truncated } = props;
  const t = useDevetekTranslations('page.adminWorkers');
  const locale = useDevetekLocale();
  const ago = (iso: string) => getDistanceFromNow(new Date(iso), locale);
  const noop = () => undefined;
  const handlers: WorkerActionHandlers = {
    onRestart: props.onRestart ?? noop,
    onUpgrade: props.onUpgrade ?? noop,
    onRemove: props.onRemove ?? noop,
  };

  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-base font-bold">{t('list.title')}</h2>
      {rows.length < 1 ? (
        <p className="rounded-2xl border bg-card p-4 text-sm text-muted-foreground">
          {t('list.empty')}
        </p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border bg-card">
          <Table className="min-w-[1080px]">
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="px-4">{t('list.worker')}</TableHead>
                <TableHead>{t('list.server')}</TableHead>
                <TableHead>{t('list.status')}</TableHead>
                <TableHead>{t('list.executor')}</TableHead>
                <TableHead>{t('list.slots')}</TableHead>
                <TableHead>{t('list.jobs')}</TableHead>
                <TableHead>{t('list.installed')}</TableHead>
                <TableHead className="px-4" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.key} data-testid={`worker-${row.key}`}>
                  <TableCell className="px-4 align-top">
                    <span className="font-mono text-sm font-semibold">
                      {row.executorId}
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      {t(`list.sources.${row.source}`)}
                    </span>
                  </TableCell>
                  <TableCell className="align-top text-sm">
                    {row.serverId ? (
                      <Link
                        to="/servers/$id"
                        params={{ id: row.serverId }}
                        className="font-medium underline-offset-4 hover:underline"
                      >
                        {row.serverHostname}
                      </Link>
                    ) : (
                      <span className="text-muted-foreground">
                        {t('list.noServer')}
                      </span>
                    )}
                    {row.serverId && (
                      <span className="block font-mono text-xs text-muted-foreground">
                        #{row.serverId}
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="align-top text-xs">
                    <StatusPill
                      size="sm"
                      tone={SHARED_WORKER_STATUS_TONES[row.status]}
                      pulse={row.status === 'removing'}
                      label={t(`status.${row.status}`)}
                    />
                    <span className="mt-1 block text-muted-foreground">
                      {row.lastSeenAt
                        ? t('list.lastSeen', { time: ago(row.lastSeenAt) })
                        : t('list.neverSeen')}
                    </span>
                    {row.source === 'server' && (
                      <span className="block text-muted-foreground">
                        {row.unitActive
                          ? t('list.unit', {
                              state: [row.unitActive, row.unitSubState]
                                .filter(Boolean)
                                .join(' / '),
                            })
                          : t('list.unitUnknown')}
                      </span>
                    )}
                    {row.removal && (
                      <span className="block font-medium">
                        {t(`removal.${row.removal.state}`, {
                          reason: row.removal.reason || '-',
                        })}
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="align-top font-mono text-xs">
                    {row.executorVersion || t('list.versionUnknown')}
                  </TableCell>
                  <TableCell className="align-top text-xs">
                    {t('list.slotsValue', {
                      running: row.runningJobs,
                      free: row.freeSlots,
                    })}
                  </TableCell>
                  <TableCell className="align-top text-xs">
                    {t('list.jobsValue', {
                      claimed: row.claimedLastHour,
                      finished: row.finishedLastHour,
                    })}
                    <span className="block text-muted-foreground">
                      {row.lastPickupAt
                        ? t('list.lastPickup', { time: ago(row.lastPickupAt) })
                        : t('list.noPickup')}
                    </span>
                  </TableCell>
                  <TableCell className="align-top text-xs leading-relaxed text-muted-foreground">
                    {row.install.settingsWrittenAt && (
                      <span className="block">
                        {t('list.installedAt', {
                          time: ago(row.install.settingsWrittenAt),
                        })}
                      </span>
                    )}
                    {row.install.codeIssuedAt && (
                      <span className="block">
                        {t('list.codeIssued', {
                          time: ago(row.install.codeIssuedAt),
                        })}
                        {row.install.action &&
                          ` · ${t(`list.installActions.${row.install.action}`)}`}
                        {row.install.byKnown &&
                          ` · ${
                            row.install.byName
                              ? t('list.by', { name: row.install.byName })
                              : t('list.byUnknown')
                          }`}
                      </span>
                    )}
                    {row.install.reasonText && (
                      <span className="block text-amber-700 dark:text-amber-400">
                        {t('list.installReason', {
                          reason: row.install.reasonText,
                        })}
                      </span>
                    )}
                    {!row.install.settingsWrittenAt &&
                      !row.install.codeIssuedAt &&
                      '-'}
                  </TableCell>
                  <TableCell className="px-4 align-top">
                    <WorkerActions row={row} {...handlers} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
      {truncated && (
        <p className="text-xs text-muted-foreground">
          {t('list.truncated', { count: rows.length })}
        </p>
      )}
    </section>
  );
}
