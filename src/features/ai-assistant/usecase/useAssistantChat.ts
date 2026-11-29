import { useCallback, useEffect, useRef, useState } from 'react';

import { useDevetekTranslations } from '@/services/i18n';

import { ApiAi } from '@/shared/api';
import type { DTOs } from '@/shared/api';
import { getApiErrorDetail } from '@/shared/libs/api-client/lib/error';

import {
  toChatActions,
  toChatEntries,
  toChatSecrets,
} from '../adapter/conversation';
import {
  readLastConversationId,
  writeLastConversationId,
} from '../lib/conversation-storage';
import { pollTurn } from '../lib/poll-turn';
import type { ChatAction, ChatEntry, ChatSecret } from '../rules/types';
import { CONVERSATION_ID_PATTERN, ChatInputSchema } from '../rules/types';

type HistoryState = 'loading' | 'ready' | 'missing';

export interface AssistantChatOptions {
  /**
   * The conversation to open. Left out, the chat resumes the last
   * conversation of the current workspace (the drawer); `null` starts a new
   * one (the full page, which keeps the conversation in its URL).
   */
  conversationId?: string | null;
  /** Called when the chat starts, adopts or leaves a conversation. */
  onConversationChange?: (conversationId: string | null) => void;
  /** Called when an answer finished, so a history list can refresh. */
  onTurnSettled?: () => void;
}

function initialConversation(requested: string | null | undefined) {
  if (requested === undefined) return readLastConversationId();
  return requested && CONVERSATION_ID_PATTERN.test(requested)
    ? requested
    : null;
}

let entrySequence = 0;
const nextId = (prefix: string) => `${prefix}-${Date.now()}-${++entrySequence}`;

const ACTION_STATUSES: Array<ChatAction['status']> = [
  'executed',
  'rejected',
  'failed',
];

function toActions(result: DTOs.AiChatResultV1): ChatAction[] {
  return toChatActions(
    (result.pending_actions ?? []).map((action) => ({
      ...action,
      status: 'pending',
    })),
  );
}

/**
 * Drives one assistant conversation: opens the requested conversation (or
 * the last one of the current workspace), sends messages, and approves or
 * rejects the changes the assistant proposes. Turns run asynchronously on
 * the server and are polled. Shared by the drawer and the full page.
 */
export default function useAssistantChat(options: AssistantChatOptions = {}) {
  const t = useDevetekTranslations();
  const [entries, setEntries] = useState<ChatEntry[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  // The conversation to open is read once, at mount; a different one
  // mounts a new chat.
  const [initialConversationId] = useState(() =>
    initialConversation(options.conversationId),
  );
  const [history, setHistory] = useState<HistoryState>(
    initialConversationId ? 'loading' : 'ready',
  );
  const [isSending, setIsSending] = useState(false);
  const refConversationId = useRef<string | null>(null);
  // Callbacks are read through a ref so a parent re-render never restarts
  // a turn or the history load.
  const refOptions = useRef(options);
  useEffect(() => {
    refOptions.current = options;
  });

  const rememberConversation = useCallback((id: string | null) => {
    const changed = refConversationId.current !== id;
    refConversationId.current = id;
    setConversationId(id);
    writeLastConversationId(id);
    if (changed) refOptions.current.onConversationChange?.(id);
  }, []);

  useEffect(() => {
    if (!initialConversationId) return;
    let cancelled = false;

    void ApiAi.Conversations.$Id
      .fetchGet({
        conversationId: initialConversationId,
      })
      .then((response) => {
        if (cancelled) return;
        if (response.$status === 'success') {
          refConversationId.current = initialConversationId;
          setConversationId(initialConversationId);
          setEntries(toChatEntries(response));
          writeLastConversationId(initialConversationId);
          setHistory('ready');
        } else {
          // Gone or not in this workspace any more: start fresh.
          writeLastConversationId(null);
          setHistory('missing');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [initialConversationId]);

  /** Shows a pending answer, runs a turn, then fills or fails the answer. */
  const runTurn = useCallback(
    async (
      start: () => Promise<
        | (DTOs.AiTurnStartedV1 & { $status: 'success' })
        | { $status: 'failed'; error: unknown }
      >,
      retryText?: string,
    ) => {
      const pendingId = nextId('assistant');
      setEntries((prev) => [
        ...prev,
        {
          id: pendingId,
          role: 'assistant',
          content: '',
          tools: [],
          status: 'pending',
        },
      ]);

      const fail = (error: string) => {
        setEntries((prev) =>
          prev.map((entry) =>
            entry.id === pendingId
              ? { ...entry, status: 'failed', error, retryText }
              : entry,
          ),
        );
      };

      const started = await start();
      if (started.$status !== 'success' || !started.turn_id) {
        fail(
          started.$status === 'failed'
            ? getApiErrorDetail(started.error)
            : t('sidepanel.aiAssistant.failedGeneric'),
        );
        refOptions.current.onTurnSettled?.();
        return null;
      }
      if (started.conversation_id)
        rememberConversation(started.conversation_id);

      const outcome = await pollTurn(
        started.turn_id,
        t('sidepanel.aiAssistant.failedGeneric'),
      );
      refOptions.current.onTurnSettled?.();
      if (!outcome.ok) {
        fail(outcome.error);
        // An approved change can have run before the assistant's report
        // failed; hand its result back so its status and one-time secrets
        // still reach the approval card.
        return outcome.result?.action_results?.length ? outcome.result : null;
      }

      const { result } = outcome;
      setEntries((prev) =>
        prev.map((entry) =>
          entry.id === pendingId
            ? {
                ...entry,
                content: result.message ?? '',
                tools: result.tools ?? [],
                actions: toActions(result),
                status: 'done',
              }
            : entry,
        ),
      );
      return result;
    },
    [rememberConversation, t],
  );

  const send = useCallback(
    async (text: string, retryOfId?: string) => {
      const parsed = ChatInputSchema.safeParse(text);
      if (!parsed.success || isSending) return false;
      const content = parsed.data;

      setIsSending(true);
      setEntries((prev) => {
        const withoutRetried = retryOfId
          ? prev.filter((entry) => entry.id !== retryOfId)
          : prev;
        if (retryOfId) return withoutRetried;
        return [
          ...withoutRetried,
          {
            id: nextId('user'),
            role: 'user',
            content,
            tools: [],
            status: 'done',
          },
        ];
      });

      const result = await runTurn(
        () =>
          ApiAi.Chat.doPost({
            payload: {
              content,
              conversation_id: refConversationId.current ?? undefined,
              async: true,
            },
          }),
        content,
      );
      setIsSending(false);
      return result !== null;
    },
    [isSending, runTurn],
  );

  const setActionStatus = useCallback(
    (actionId: string, status: ChatAction['status']) => {
      setEntries((prev) =>
        prev.map((entry) =>
          entry.actions?.some((action) => action.id === actionId)
            ? {
                ...entry,
                actions: entry.actions.map((action) =>
                  action.id === actionId ? { ...action, status } : action,
                ),
              }
            : entry,
        ),
      );
    },
    [],
  );

  const setActionSecrets = useCallback(
    (actionId: string, secrets: ChatSecret[]) => {
      setEntries((prev) =>
        prev.map((entry) =>
          entry.actions?.some((action) => action.id === actionId)
            ? {
                ...entry,
                actions: entry.actions.map((action) =>
                  action.id === actionId ? { ...action, secrets } : action,
                ),
              }
            : entry,
        ),
      );
    },
    [],
  );

  /** Approves or rejects a proposed change; the assistant then reports. */
  const decide = useCallback(
    async (
      action: ChatAction,
      approve: boolean,
      secretValues?: Record<string, string>,
    ) => {
      if (isSending || action.status !== 'pending') return;
      setIsSending(true);
      setActionStatus(action.id, 'deciding');

      const result = await runTurn(() =>
        ApiAi.Chat.Approval.doPost({
          payload: {
            action_id: action.id,
            decision: approve ? 'approve' : 'reject',
            async: true,
            ...(approve && secretValues ? { secrets: secretValues } : {}),
          },
        }),
      );

      const actionResult = result?.action_results?.find(
        (entry) => entry.action_id === action.id,
      );
      const reported = actionResult?.status as ChatAction['status'] | undefined;
      const secrets = toChatSecrets(actionResult?.secrets);
      if (secrets.length > 0) {
        setActionSecrets(action.id, secrets);
      }
      if (reported && ACTION_STATUSES.includes(reported)) {
        setActionStatus(action.id, reported);
      } else if (result) {
        setActionStatus(action.id, approve ? 'executed' : 'rejected');
      } else {
        // The decision may or may not have been recorded; let the user retry,
        // the server accepts only one decision per action.
        setActionStatus(action.id, 'pending');
      }
      setIsSending(false);
    },
    [isSending, runTurn, setActionSecrets, setActionStatus],
  );

  const retry = useCallback(
    (entry: ChatEntry) =>
      entry.retryText
        ? send(entry.retryText, entry.id)
        : Promise.resolve(false),
    [send],
  );

  const startNewConversation = useCallback(() => {
    if (isSending) return;
    rememberConversation(null);
    setEntries([]);
    setHistory('ready');
  }, [isSending, rememberConversation]);

  return {
    entries,
    conversationId,
    isLoadingHistory: history === 'loading',
    /** The requested conversation could not be opened; a new one starts. */
    isMissingConversation:
      history === 'missing' && options.conversationId !== undefined,
    isSending,
    send,
    retry,
    decide,
    startNewConversation,
  };
}
