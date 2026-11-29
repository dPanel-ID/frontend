import { useState } from 'react';

import { ApiServer } from '@/shared/api';
import type { Dto as ServerFindDto } from '@/shared/api/server.find';
import { useApiGet } from '@/shared/libs/api-client';
import { workspaceHeaders } from '@/shared/libs/api-client/config';

import { toAgentServerOption } from '../lib/agent-servers';
import type { AgentServerOption } from '../lib/agent-servers';

const PAGE_SIZE = 8;

interface Params {
  /** Lists this workspace's servers; omitted lists the selected one's. */
  workspaceId?: string;
}

/** A searchable, paged list of the workspace's servers for the picker. */
export default function useAgentServers(params: Params) {
  const { workspaceId } = params;
  const [page, setPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');

  const recipe = ApiServer.Find.recipe({
    page,
    pageSize: PAGE_SIZE,
    searchQuery: searchQuery.trim() || undefined,
  });
  const [response, refresh, meta] = useApiGet<ServerFindDto>(
    workspaceId
      ? { ...recipe, headers: workspaceHeaders(workspaceId) }
      : recipe,
  );

  const data =
    response.$status === 'success'
      ? response
      : response.$status === 'loading'
        ? response.prevData
        : undefined;
  // Agents are judged at the time the list was read, not at render.
  const now = meta.receivedAt ?? 0;
  const servers: AgentServerOption[] = (data?.machines ?? [])
    .map((machine) => toAgentServerOption(machine, now))
    .filter((server) => server != null);

  return {
    servers,
    loading: !data && response.$status !== 'failed',
    error: response.$status === 'failed' ? response.error : null,
    refresh,
    page: Math.min(page, Math.max(1, data?.pagination.total_page ?? 1)),
    totalPage: Math.max(1, data?.pagination.total_page ?? 1),
    setPage,
    searchQuery,
    setSearchQuery: (value: string) => {
      setSearchQuery(value);
      setPage(1);
    },
  };
}
