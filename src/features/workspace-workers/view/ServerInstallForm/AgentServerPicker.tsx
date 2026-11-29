import { CheckIcon, ServerIcon } from 'lucide-react';

import { useDevetekTranslations } from '@/services/i18n';

import { getApiErrorDetail } from '@/shared/libs/api-client/lib/error';
import { cn } from '@/shared/libs/tailwind/cn';
import {
  DataPanelPagination,
  DataPanelRetry,
  DataPanelSearch,
  DataPanelState,
} from '@/shared/presentation/organisms/DataPanel';

import type { AgentServerOption } from '../../lib/agent-servers';
import useAgentServers from '../../usecase/use-agent-servers';

interface AgentServerPickerProps {
  /** Lists this workspace's servers; omitted lists the selected one's. */
  workspaceId?: string;
  labelId: string;
  value: AgentServerOption | null;
  onChange: (server: AgentServerOption) => void;
}

/**
 * Pick one server of the workspace whose dPanel Agent can install a worker.
 * Servers without a reporting, recent agent are shown but cannot be picked,
 * with the reason.
 */
export default function AgentServerPicker(props: AgentServerPickerProps) {
  const { labelId, onChange, value, workspaceId } = props;
  const t = useDevetekTranslations('widget.workers.install.server');
  const servers = useAgentServers({ workspaceId });

  return (
    <div className="grid gap-2">
      <DataPanelSearch
        value={servers.searchQuery}
        placeholder={t('search')}
        onChange={servers.setSearchQuery}
      />

      {servers.error && servers.servers.length === 0 ? (
        <DataPanelState
          state="failed"
          title={t('loadFailed')}
          description={getApiErrorDetail(servers.error)}
          action={<DataPanelRetry onClick={() => servers.refresh()} />}
        />
      ) : servers.loading ? (
        <DataPanelState state="loading" title={t('loading')} />
      ) : servers.servers.length === 0 ? (
        <DataPanelState
          state="empty"
          title={servers.searchQuery ? t('noMatch') : t('empty')}
        />
      ) : (
        <div
          role="radiogroup"
          aria-labelledby={labelId}
          className="grid gap-1.5 sm:grid-cols-2"
        >
          {servers.servers.map((server) => {
            const picked = value?.id === server.id;
            const usable = server.agent === 'online';

            return (
              <button
                key={server.id}
                type="button"
                role="radio"
                aria-checked={picked}
                disabled={!usable}
                onClick={() => onChange(server)}
                className={cn(
                  'flex items-center gap-2.5 rounded-lg border bg-background/60 px-3 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40',
                  usable
                    ? 'hover:border-sky-400/40'
                    : 'cursor-not-allowed opacity-60',
                  picked && 'border-sky-400/60 bg-sky-500/5',
                )}
              >
                <span className="flex size-7 shrink-0 items-center justify-center rounded-md border border-violet-400/30 bg-violet-500/10 text-violet-600 dark:text-violet-300">
                  <ServerIcon className="size-3.5" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">
                    {server.hostname}
                  </span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {[t(`agent.${server.agent}`), server.address]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                </span>
                <span
                  aria-hidden
                  className={cn(
                    'flex size-5 shrink-0 items-center justify-center rounded-full border',
                    picked && 'border-sky-500 bg-sky-500 text-white',
                  )}
                >
                  {picked && <CheckIcon className="size-3" />}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {servers.totalPage > 1 && (
        <DataPanelPagination
          page={servers.page}
          totalPage={servers.totalPage}
          onPageChange={servers.setPage}
        />
      )}
    </div>
  );
}
