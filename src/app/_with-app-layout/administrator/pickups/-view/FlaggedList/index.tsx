import dayjs from 'dayjs';

import { useDevetekTranslations } from '@/services/i18n';

import { getApiErrorDetail } from '@/shared/libs/api-client/lib/error';
import type { ResponseError } from '@/shared/libs/api-client/rules/types';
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

import {
  PICKUP_FLAG_TONES,
  formatWait,
  pickupFlags,
} from '../../-lib/describe-pickup';
import { useAdminPickupsDataModel } from '../../-model/pickups-data';

function Loading() {
  return <div className="h-40 animate-pulse rounded-2xl border bg-card" />;
}

function Failed(props: ResponseError) {
  const refresh = useAdminPickupsDataModel((s) => s.refresh);

  return (
    <div className="rounded-2xl border bg-card p-4">
      <FailedState.WallCentered.Retryable
        errorPayload={getApiErrorDetail(props.error)}
        onClickRetry={() => refresh()}
      />
    </div>
  );
}

/** The jobs of the last day that broke the budget, newest first. */
export default buildResponseView({
  useResponse: () => useAdminPickupsDataModel((s) => s.report),
  fallbackError: Failed,
  fallbackLoading: Loading,
  render: function Render(props) {
    const t = useDevetekTranslations('page.adminPickups.flagged');
    const { items } = props;

    return (
      <section className="flex flex-col gap-2">
        <h2 className="text-base font-bold">{t('title')}</h2>
        {items.length < 1 ? (
          <p className="rounded-2xl border bg-card p-4 text-sm text-muted-foreground">
            {t('empty')}
          </p>
        ) : (
          <div className="overflow-x-auto rounded-2xl border bg-card">
            <Table className="min-w-[1080px]">
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="px-4">{t('execution')}</TableHead>
                  <TableHead>{t('flag')}</TableHead>
                  <TableHead>{t('pool')}</TableHead>
                  <TableHead>{t('wait')}</TableHead>
                  <TableHead>{t('worker')}</TableHead>
                  <TableHead>{t('when')}</TableHead>
                  <TableHead className="px-4">{t('detail')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((item) => {
                  const pickup = item.pickup ?? {};
                  const when =
                    item.crossed_at ?? pickup.stalled_at ?? item.queued_at;
                  return (
                    <TableRow key={item.execution_id}>
                      <TableCell className="px-4 font-mono text-xs">
                        {item.execution_id}
                        {item.organization_id && (
                          <span className="block text-muted-foreground">
                            {t('workspace', { id: item.organization_id })}
                          </span>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {pickupFlags(item).map((flag) => (
                            <StatusPill
                              key={flag}
                              size="sm"
                              tone={PICKUP_FLAG_TONES[flag]}
                              label={t(`flags.${flag}`)}
                            />
                          ))}
                        </div>
                      </TableCell>
                      <TableCell>{pickup.pool || '-'}</TableCell>
                      <TableCell>
                        {formatWait(pickup.wait_ms)}
                        {pickup.waiting && (
                          <span className="block text-xs text-muted-foreground">
                            {t('stillWaiting')}
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="text-xs">
                        {item.stalled_worker_id || pickup.worker_id || '-'}
                      </TableCell>
                      <TableCell className="text-xs">
                        {when ? dayjs(when).format('MMM D, HH:mm:ss') : '-'}
                      </TableCell>
                      <TableCell className="px-4 text-xs leading-relaxed">
                        {pickup.message}
                        {pickup.stall_message && (
                          <span className="block text-muted-foreground">
                            {pickup.stall_message}
                          </span>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </section>
    );
  },
});
