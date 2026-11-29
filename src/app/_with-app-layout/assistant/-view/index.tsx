import { useId, useState } from 'react';

import { ApiAi } from '@/shared/api';
import type { DTOs } from '@/shared/api';

import { toHistoryItems } from '../-lib/history';
import useActiveConversation from '../-usecase/use-active-conversation';
import type { NavigateToConversation } from '../-usecase/use-active-conversation';
import useDeleteConversation from '../-usecase/use-delete-conversation';

import ConversationPane from './ConversationPane';
import Header from './Header';
import HistoryPane from './HistoryPane';
import type { HistoryListState } from './HistoryPane';

interface Props {
  urlConversationId: string | null;
  navigate: NavigateToConversation;
}

/** The full-page assistant: history on the left, the open chat on the right. */
export default function AssistantView(props: Props) {
  const { urlConversationId, navigate } = props;

  const historyPaneId = useId();
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const active = useActiveConversation(urlConversationId, navigate);

  const [conversations, refetchConversations] = ApiAi.Conversations.useGet({
    options: { silentRefresh: true },
  });

  // Deleted rows leave at once, before the list is fetched again.
  const [removedIds, setRemovedIds] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const withoutRemoved = (data: DTOs.AiConversationV1[]) =>
    toHistoryItems(data).filter((item) => !removedIds.has(item.id));

  const list: HistoryListState = (() => {
    if (conversations.$status === 'success') {
      return { status: 'success', items: withoutRemoved(conversations) };
    }
    if (conversations.$status === 'loading' && conversations.prevData) {
      return {
        status: 'success',
        items: withoutRemoved(conversations.prevData),
      };
    }
    if (conversations.$status === 'failed') return { status: 'failed' };
    return { status: 'loading' };
  })();

  const refreshHistory = () =>
    refetchConversations({ abortInFlight: false, background: true });

  const deletion = useDeleteConversation({
    onRemoved: (conversationId) => {
      setRemovedIds((prev) => new Set(prev).add(conversationId));
      if (conversationId === active.conversationId) {
        active.leaveDeletedConversation();
      }
      refreshHistory();
    },
  });

  const activeTitle =
    list.status === 'success'
      ? (list.items.find((item) => item.id === active.conversationId)?.title ??
        '')
      : '';

  const handleOpen = (conversationId: string) => {
    setIsHistoryOpen(false);
    active.openConversation(conversationId);
  };

  const handleNew = () => {
    setIsHistoryOpen(false);
    active.startNewConversation();
  };

  const handleConversationChange = (conversationId: string | null) => {
    active.adoptConversation(conversationId);
    refreshHistory();
  };

  return (
    <div className="flex flex-col gap-4">
      <Header />

      {/* One box below the hero: tall enough for a real conversation, never
          taller than the screen, so the composer stays in view. On phones
          the hero scrolls away and the box fills the screen below the bar. */}
      <div className="grid h-[calc(100svh-5.5rem)] min-h-[26rem] md:h-[calc(100svh-15rem)] md:min-h-[30rem] gap-3 md:grid-cols-[17rem_minmax(0,1fr)] lg:grid-cols-[19rem_minmax(0,1fr)]">
        <HistoryPane
          id={historyPaneId}
          className={isHistoryOpen ? 'flex' : 'hidden md:flex'}
          list={list}
          activeConversationId={active.conversationId}
          onOpen={handleOpen}
          onNew={handleNew}
          onRetry={() => refetchConversations({ abortInFlight: true })}
          onDelete={deletion.requestDelete}
          deletingId={deletion.deletingId}
          onClose={() => setIsHistoryOpen(false)}
        />
        <ConversationPane
          className={isHistoryOpen ? 'hidden md:flex' : 'flex'}
          historyPaneId={historyPaneId}
          isHistoryOpen={isHistoryOpen}
          onToggleHistory={() => setIsHistoryOpen((value) => !value)}
          title={activeTitle}
          chatKey={active.chatKey}
          conversationId={active.conversationId}
          onConversationChange={handleConversationChange}
          onTurnSettled={refreshHistory}
        />
      </div>
    </div>
  );
}
