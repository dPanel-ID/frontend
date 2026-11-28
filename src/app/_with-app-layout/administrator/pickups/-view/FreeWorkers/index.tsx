import dayjs from 'dayjs';

import { useDevetekTranslations } from '@/services/i18n';

import { useAdminPickupsDataModel } from '../../-model/pickups-data';

/** Workers with a free slot right now, as the claim polls show them. */
export default function FreeWorkers() {
  const t = useDevetekTranslations('page.adminPickups.free');
  const report = useAdminPickupsDataModel((s) => s.report);
  if (report.$status !== 'success') return null;

  const workers = report.freeWorkers;

  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-base font-bold">{t('title')}</h2>
      {workers.length < 1 ? (
        <p className="rounded-2xl border bg-card p-4 text-sm text-muted-foreground">
          {report.presenceReady ? t('none') : t('warmingUp')}
        </p>
      ) : (
        <ul className="flex flex-wrap gap-2">
          {workers.map((worker) => (
            <li
              key={`${worker.pool}/${worker.scope}/${worker.worker_id}`}
              className="rounded-xl border bg-card px-3 py-2 text-xs"
            >
              <span className="font-semibold">{worker.worker_id}</span>
              <span className="ml-2 text-muted-foreground">
                {worker.pool}
                {worker.scope ? ` · ${worker.scope}` : ''}
                {worker.free_since
                  ? ` · ${t('since', { time: dayjs(worker.free_since).format('HH:mm:ss') })}`
                  : ''}
              </span>
            </li>
          ))}
        </ul>
      )}
      <p className="text-[0.7rem] text-muted-foreground">
        {t('footnote', {
          budget: Math.round(report.budgetSeconds / 60),
          longStep: Math.round(report.longStepSeconds / 60),
        })}
      </p>
    </section>
  );
}
