import {
  CircleAlertIcon,
  CpuIcon,
  HourglassIcon,
  TimerOffIcon,
} from 'lucide-react';

import { useDevetekTranslations } from '@/services/i18n';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/presentation/atoms/Table';
import { StatTile } from '@/shared/presentation/molecules/StatTile';

import {
  countPickupFlags,
  formatWait,
  toPickupPoolRows,
} from '../../-lib/describe-pickup';
import type { PickupPoolRow } from '../../-lib/describe-pickup';
import { useAdminPickupsDataModel } from '../../-model/pickups-data';

/** Counts of the last day and pickup waits per pool. */
export default function Overview() {
  const t = useDevetekTranslations('page.adminPickups.overview');
  const report = useAdminPickupsDataModel((s) => s.report);

  const data =
    report.$status === 'success'
      ? report
      : report.$status === 'loading'
        ? report.prevData
        : undefined;
  const loading = !data;
  const counts = countPickupFlags(data?.items ?? []);
  const stalled = counts.stalled_after_claim + counts.long_step;

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
        <StatTile
          icon={CircleAlertIcon}
          tone={counts.abnormal ? 'red' : 'emerald'}
          label={t('abnormal')}
          value={counts.abnormal}
          hint={t('abnormalHint')}
          loading={loading}
        />
        <StatTile
          icon={TimerOffIcon}
          tone={stalled ? 'red' : 'neutral'}
          label={t('stalled')}
          value={stalled}
          hint={t('stalledHint')}
          loading={loading}
        />
        <StatTile
          icon={HourglassIcon}
          tone={counts.no_free_worker ? 'amber' : 'neutral'}
          label={t('capacity')}
          value={counts.no_free_worker}
          hint={t('capacityHint')}
          loading={loading}
        />
        <StatTile
          icon={CpuIcon}
          tone="sky"
          label={t('freeNow')}
          value={data?.freeWorkers.length ?? 0}
          hint={
            data?.presenceReady === false ? t('warmingUp') : t('freeNowHint')
          }
          loading={loading}
        />
      </div>

      {data && <PoolTable rows={toPickupPoolRows(data.stats)} />}
    </div>
  );
}

function PoolTable(props: { rows: PickupPoolRow[] }) {
  const t = useDevetekTranslations('page.adminPickups.pools');

  if (props.rows.length < 1) {
    return (
      <p className="rounded-2xl border bg-card p-4 text-sm text-muted-foreground">
        {t('empty')}
      </p>
    );
  }

  return (
    <div className="overflow-x-auto rounded-2xl border bg-card">
      <Table className="min-w-[720px]">
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="px-4">{t('pool')}</TableHead>
            <TableHead>{t('hourCount')}</TableHead>
            <TableHead>{t('hourP50')}</TableHead>
            <TableHead>{t('hourP95')}</TableHead>
            <TableHead>{t('dayCount')}</TableHead>
            <TableHead>{t('dayP50')}</TableHead>
            <TableHead>{t('dayP95')}</TableHead>
            <TableHead>{t('dayMax')}</TableHead>
            <TableHead className="px-4">{t('overBudget')}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {props.rows.map((row) => (
            <TableRow key={row.pool}>
              <TableCell className="px-4 font-medium">{row.pool}</TableCell>
              <TableCell>{row.hour?.count ?? 0}</TableCell>
              <TableCell>
                {row.hour?.count ? formatWait(row.hour.p50_ms) : '-'}
              </TableCell>
              <TableCell>
                {row.hour?.count ? formatWait(row.hour.p95_ms) : '-'}
              </TableCell>
              <TableCell>{row.day?.count ?? 0}</TableCell>
              <TableCell>
                {row.day?.count ? formatWait(row.day.p50_ms) : '-'}
              </TableCell>
              <TableCell>
                {row.day?.count ? formatWait(row.day.p95_ms) : '-'}
              </TableCell>
              <TableCell>
                {row.day?.count ? formatWait(row.day.max_ms) : '-'}
              </TableCell>
              <TableCell className="px-4">
                {row.day?.over_budget ?? 0}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
