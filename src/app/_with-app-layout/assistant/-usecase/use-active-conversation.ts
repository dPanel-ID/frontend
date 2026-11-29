import { useCallback, useState } from 'react';

import { resolveChatKey } from '../-lib/chat-key';
import type { AdoptedConversation } from '../-lib/chat-key';

export interface NavigateToConversation {
  (conversationId: string | null, options: { replace: boolean }): void;
}

/**
 * Keeps the open conversation in the URL and decides when the chat must
 * remount. Picking a conversation or starting a new one pushes a history
 * entry; a conversation the chat creates replaces the current one.
 */
export default function useActiveConversation(
  urlConversationId: string | null,
  navigate: NavigateToConversation,
) {
  const [adopted, setAdopted] = useState<AdoptedConversation | null>(null);
  const [newChatSequence, setNewChatSequence] = useState(0);

  const chatKey = resolveChatKey(urlConversationId, adopted, newChatSequence);

  /** Opens a conversation from the history list. */
  const openConversation = useCallback(
    (conversationId: string) => {
      if (conversationId === urlConversationId) return;
      navigate(conversationId, { replace: false });
    },
    [navigate, urlConversationId],
  );

  /** Starts an empty chat, even when one is already open. */
  const startNewConversation = useCallback(() => {
    setNewChatSequence((value) => value + 1);
    navigate(null, { replace: urlConversationId === null });
  }, [navigate, urlConversationId]);

  /**
   * The open conversation was deleted: opens an empty chat in its place,
   * replacing the history entry so Back never returns to it.
   */
  const leaveDeletedConversation = useCallback(() => {
    setNewChatSequence((value) => value + 1);
    navigate(null, { replace: true });
  }, [navigate]);

  /** The chat started (or was handed) a conversation of its own. */
  const adoptConversation = useCallback(
    (conversationId: string | null) => {
      if (!conversationId || conversationId === urlConversationId) return;
      setAdopted({ id: conversationId, key: chatKey });
      navigate(conversationId, { replace: true });
    },
    [chatKey, navigate, urlConversationId],
  );

  return {
    chatKey,
    conversationId: urlConversationId,
    openConversation,
    startNewConversation,
    leaveDeletedConversation,
    adoptConversation,
  };
}
