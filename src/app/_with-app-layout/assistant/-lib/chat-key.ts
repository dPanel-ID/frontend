/** A conversation the mounted chat started itself, and the key it runs under. */
export interface AdoptedConversation {
  id: string;
  key: string;
}

/**
 * The React key of the mounted chat. A conversation picked from the URL
 * (history list, back button, refresh) mounts a fresh chat; one the chat
 * created while sending keeps the chat it started in, so the answer being
 * polled is not thrown away when the URL catches up.
 */
export function resolveChatKey(
  urlConversationId: string | null,
  adopted: AdoptedConversation | null,
  newChatSequence: number,
): string {
  if (urlConversationId && adopted?.id === urlConversationId) {
    return adopted.key;
  }
  return urlConversationId ?? `new-${newChatSequence}`;
}
