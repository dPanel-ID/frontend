import { Link } from '@tanstack/react-router';

import { useDevetekTranslations } from '@/services/i18n';

import { StatusPill } from '@/shared/presentation/molecules/StatusPill';

import { useAdminWorkersDataModel } from '../../-model/workers-data';

const PROBLEMS = [
  'agent_offline',
  'agent_too_old',
  'check_failed',
  'check_pending',
] as const;

/**
 * The selected workspace's servers and whether each was checked, so a
 * worker missing from an unchecked server is not mistaken for none.
 */
export default function Servers() {
  const t = useDevetekTranslations('page.adminWorkers.servers');
  const servers = useAdminWorkersDataModel((s) =>
    s.pool.$status === 'success' ? s.pool.servers : [],
  );
  if (servers.length < 1) return null;

  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-base font-bold">{t('title')}</h2>
      <ul className="flex flex-wrap gap-2">
        {servers.map((server) => {
          const problem = PROBLEMS.find((known) => known === server.problem);
          return (
            <li
              key={server.id}
              className="flex items-center gap-2 rounded-xl border bg-card px-3 py-2 text-xs"
            >
              <Link
                to="/servers/$id"
                params={{ id: server.id ?? '' }}
                className="font-semibold underline-offset-4 hover:underline"
              >
                {server.hostname || server.id}
              </Link>
              <span className="font-mono text-muted-foreground">
                {server.agent_version}
              </span>
              <StatusPill
                size="sm"
                tone={server.checked ? 'success' : 'warning'}
                label={
                  server.checked
                    ? server.units_only
                      ? t('checkedUnits')
                      : t('checked')
                    : t(`problems.${problem ?? 'check_failed'}`)
                }
              />
            </li>
          );
        })}
      </ul>
    </section>
  );
}
