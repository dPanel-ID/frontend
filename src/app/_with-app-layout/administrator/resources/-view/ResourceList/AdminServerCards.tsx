import { RefreshCcwDotIcon } from 'lucide-react';

import { useDevetekTranslations } from '@/services/i18n';

import { serverDisplayName } from '@/entities/server/lib/describeServer';
import type { ServerCard as ServerCardModel } from '@/entities/server/rules/schema';

import type { AdminServerStats } from '@/shared/api/admin.server.find';
import { Button } from '@/shared/presentation/atoms/ButtonV2';

import { CopyableId } from '../-presentation/CopyableId';
import { WorkspaceBadge } from '../-presentation/WorkspaceBadge';
import { useAdminResourcesDataModel } from '../../-model/resources-data';
import useSetupServerAgentUsecase from '../../-usecase/use-setup-server-agent';
import ServerCard from '../../../../servers/-view/ServerList/ServerCard';

interface AdminServerCardsProps {
  servers: ServerCardModel[];
  /** Keyed by server ID. */
  stats: Record<string, AdminServerStats>;
  /** When the servers were last read from the API (client clock). */
  checkedAt?: number;
}

/**
 * The servers page's own card, read-only: an administrator sees the same
 * card the owner sees, with live usage, and only the platform's own action
 * (setting the agent up again), never the owner's.
 */
export default function AdminServerCards(props: AdminServerCardsProps) {
  const { checkedAt, servers, stats } = props;
  const t = useDevetekTranslations('page.adminResources.setupAgent');
  const refreshServers = useAdminResourcesDataModel((s) => s.refreshServers);
  const [setupAgent] = useSetupServerAgentUsecase({
    onSuccess: () => refreshServers(),
  });

  return (
    <div className="flex flex-col gap-3">
      {servers.map((server) => {
        const isTeam = Boolean(
          server.ownership.teamId || server.ownership.team,
        );
        const id = String(server.id);
        const hostname = serverDisplayName(server) || id;
        return (
          <ServerCard
            key={server.id}
            server={server}
            applicationCount={stats[server.id]?.applications ?? 0}
            loadBalancerCount={stats[server.id]?.load_balancers ?? 0}
            agentCheckedAt={checkedAt}
            badge={
              <>
                <CopyableId id={server.id} />
                <WorkspaceBadge
                  type={isTeam ? 'team' : 'personal'}
                  name={server.ownership.team}
                  id={server.ownership.teamId}
                />
                <Button
                  type="button"
                  size="sm"
                  buttonColor="secondary"
                  buttonStyle="ghost"
                  aria-label={t('label', { server: hostname })}
                  title={t('label', { server: hostname })}
                  onClick={(event) => {
                    event.stopPropagation();
                    setupAgent({ id, hostname });
                  }}
                >
                  <RefreshCcwDotIcon aria-hidden />
                  {t('action')}
                </Button>
              </>
            }
          />
        );
      })}
    </div>
  );
}
