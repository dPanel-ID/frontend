import { ActivityIcon, CpuIcon, ServerOffIcon, UsersIcon } from 'lucide-react';

import { useDevetekTranslations } from '@/services/i18n';

import { StatTile } from '@/shared/presentation/molecules/StatTile';

import {
  summarizeSharedWorkers,
  uncheckedServers,
} from '../../-lib/describe-shared-worker';
import { useAdminWorkersDataModel } from '../../-model/workers-data';

/** Connected workers, listed workers, last hour's jobs, unchecked servers. */
export default function Overview() {
  const t = useDevetekTranslations('page.adminWorkers.overview');
  const pool = useAdminWorkersDataModel((s) => s.pool);

  const data =
    pool.$status === 'success'
      ? pool
      : pool.$status === 'loading'
        ? pool.prevData
        : undefined;
  const loading = !data;
  const rows = data?.rows ?? [];
  const unchecked = uncheckedServers(data?.servers).length;

  return (
    <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
      <StatTile
        icon={CpuIcon}
        tone={data && data.connected < 1 ? 'red' : 'emerald'}
        label={t('connected')}
        value={data?.connected ?? 0}
        hint={
          data?.presenceReady === false ? t('warmingUp') : t('connectedHint')
        }
        loading={loading}
      />
      <StatTile
        icon={UsersIcon}
        tone="sky"
        label={t('workers')}
        value={rows.length}
        hint={t('workersHint')}
        loading={loading}
      />
      <StatTile
        icon={ActivityIcon}
        tone="neutral"
        label={t('claimed')}
        value={summarizeSharedWorkers(rows).claimedLastHour}
        hint={t('claimedHint')}
        loading={loading}
      />
      <StatTile
        icon={ServerOffIcon}
        tone={unchecked ? 'amber' : 'neutral'}
        label={t('unchecked')}
        value={unchecked}
        hint={t('uncheckedHint')}
        loading={loading}
      />
    </div>
  );
}
