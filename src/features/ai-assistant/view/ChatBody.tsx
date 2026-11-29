import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';

import {
  ArrowDownIcon,
  CircleAlertIcon,
  Maximize2Icon,
  MessageSquarePlusIcon,
  SendHorizontalIcon,
} from 'lucide-react';

import { useDevetekTranslations } from '@/services/i18n';
import Layout from '@/services/sidepanel/ui/presentation/Layout/General';

import { Button } from '@/shared/presentation/atoms/ButtonV2';
import Shimmer from '@/shared/presentation/atoms/Shimmer';
import { TextArea } from '@/shared/presentation/atoms/TextArea';

import { pendingActions } from '../lib/pending-actions';
import {
  STICK_THRESHOLD_PX,
  classifyEntriesChange,
  distanceFromBottom,
  shouldStickToBottom,
} from '../lib/scroll-follow';
import type { ScrollReason } from '../lib/scroll-follow';
import type { ChatAction, ChatEntry } from '../rules/types';
import useAssistantChat from '../usecase/useAssistantChat';
import type { AssistantChatOptions } from '../usecase/useAssistantChat';

import EmptyIntro from './-presentation/EmptyIntro';
import MessageBubble from './-presentation/MessageBubble';
import PendingDock from './-presentation/PendingDock';

const MAX_LENGTH = 8000;
const COUNTER_FROM = 7000;

/** The first message still visible, and where it sits in the viewport. */
type ScrollAnchor = { id: string; offset: number };

function findAnchor(container: HTMLElement): ScrollAnchor | null {
  const top = container.getBoundingClientRect().top;
  const items = container.querySelectorAll<HTMLElement>('[data-entry-id]');
  for (const item of items) {
    const rect = item.getBoundingClientRect();
    if (rect.bottom > top) {
      return { id: item.dataset.entryId ?? '', offset: rect.top - top };
    }
  }
  return null;
}

/**
 * Moves the view so the anchor message stays where the reader saw it, even
 * when something above it grew or shrank. Returns whether it scrolled.
 */
function restoreAnchor(
  container: HTMLElement,
  anchor: ScrollAnchor | null,
): boolean {
  if (!anchor) return false;
  const items = container.querySelectorAll<HTMLElement>('[data-entry-id]');
  const item = Array.from(items).find(
    (candidate) => candidate.dataset.entryId === anchor.id,
  );
  if (!item) return false;
  const offset =
    item.getBoundingClientRect().top - container.getBoundingClientRect().top;
  const delta = offset - anchor.offset;
  if (delta === 0) return false;
  container.scrollTop += delta;
  return true;
}

export interface ChatBodyProps extends AssistantChatOptions {
  /**
   * Hides the "New conversation" button above the messages, for a host
   * that offers its own (the full page's history list).
   */
  hideNewConversation?: boolean;
  /** Shows an "Open full page" button that hands the conversation over. */
  onOpenFullPage?: (conversationId: string | null) => void;
}

/**
 * The conversation itself; mounted only for a signed-in user when the
 * assistant is reachable. The drawer and the full page both render it,
 * inside a flex column that gives it its height.
 */
export default function ChatBody(props: ChatBodyProps) {
  const { hideNewConversation, onOpenFullPage, ...chatOptions } = props;
  const t = useDevetekTranslations();
  const inputId = useId();
  const chat = useAssistantChat(chatOptions);
  const [draft, setDraft] = useState('');
  const refScroll = useRef<HTMLDivElement>(null);
  const refInput = useRef<HTMLTextAreaElement>(null);
  // Stick-to-bottom bookkeeping, measured before each update lands.
  const refReason = useRef<ScrollReason | null>('open');
  // True from a card action until the reader scrolls away: every update of
  // that turn then follows the latest message.
  const refFollowing = useRef(false);
  const refDistance = useRef(0);
  const refAnchor = useRef<ScrollAnchor | null>(null);
  const refPrevEntries = useRef<ChatEntry[]>([]);
  // Set when the chat itself scrolled to keep the anchor, so that scroll
  // event is not mistaken for the reader returning to the bottom.
  const refSelfScrolled = useRef(false);
  const [isAwayFromBottom, setIsAwayFromBottom] = useState(false);

  const remember = (container: HTMLElement) => {
    refDistance.current = distanceFromBottom(container);
    refAnchor.current = findAnchor(container);
  };

  // Follows the newest message when the reader asked for it, acted on a
  // card, or was already at the bottom; otherwise keeps the view still.
  useLayoutEffect(() => {
    const container = refScroll.current;
    if (!container) return;
    const reason =
      refReason.current ??
      (refFollowing.current
        ? 'action'
        : classifyEntriesChange(refPrevEntries.current, chat.entries));
    refReason.current = null;
    refPrevEntries.current = chat.entries;

    if (shouldStickToBottom(refDistance.current, reason)) {
      container.scrollTop = container.scrollHeight;
    } else if (restoreAnchor(container, refAnchor.current)) {
      refSelfScrolled.current = true;
    }
    refDistance.current = distanceFromBottom(container);
    refAnchor.current = findAnchor(container);

    const frame = requestAnimationFrame(() =>
      setIsAwayFromBottom(distanceFromBottom(container) > STICK_THRESHOLD_PX),
    );
    return () => cancelAnimationFrame(frame);
  }, [chat.entries]);

  useEffect(() => {
    refInput.current?.focus();
  }, []);

  const pending = pendingActions(chat.entries);

  const canSend =
    draft.trim().length > 0 && draft.length <= MAX_LENGTH && !chat.isSending;

  const handleScroll = () => {
    const container = refScroll.current;
    if (!container) return;
    remember(container);
    const isAway = refDistance.current > STICK_THRESHOLD_PX;
    // Scrolling away from the latest message stops following a card action.
    if (isAway && !refSelfScrolled.current) refFollowing.current = false;
    refSelfScrolled.current = false;
    setIsAwayFromBottom(isAway);
  };

  /** Follows the latest message while the chat reacts to a button press. */
  const followLatest = () => {
    refReason.current = 'action';
    refFollowing.current = true;
  };

  const jumpToLatest = () => {
    const container = refScroll.current;
    if (!container) return;
    refFollowing.current = false;
    container.scrollTop = container.scrollHeight;
    remember(container);
    setIsAwayFromBottom(false);
  };

  const startNewConversation = () => {
    refReason.current = 'reset';
    refFollowing.current = false;
    chat.startNewConversation();
  };

  const submit = async (text: string) => {
    if (chat.isSending) return;
    refReason.current = 'send';
    refFollowing.current = false;
    setDraft('');
    const sent = await chat.send(text);
    if (!sent) refInput.current?.focus();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (
      event.key !== 'Enter' ||
      event.shiftKey ||
      event.nativeEvent.isComposing
    )
      return;
    event.preventDefault();
    if (canSend) void submit(draft);
  };

  const handleRetry = (entry: ChatEntry) => {
    followLatest();
    void chat.retry(entry);
  };

  const handleDecide = (
    action: ChatAction,
    approve: boolean,
    secrets?: Record<string, string>,
  ) => {
    followLatest();
    void chat.decide(action, approve, secrets);
  };

  const showNewConversation = !hideNewConversation && chat.entries.length > 0;

  return (
    <>
      {(showNewConversation || onOpenFullPage) && (
        <div className="flex justify-end gap-2 px-4 pb-2">
          {onOpenFullPage && (
            <Button
              size="xs"
              buttonColor="secondary"
              buttonStyle="outline"
              onClick={() => onOpenFullPage(chat.conversationId)}
              aria-label={t('sidepanel.aiAssistant.openFullPage')}
              title={t('sidepanel.aiAssistant.openFullPage')}
            >
              <Maximize2Icon aria-hidden />
              {t('sidepanel.aiAssistant.openFullPage')}
            </Button>
          )}
          {showNewConversation && (
            <Button
              size="xs"
              buttonColor="secondary"
              disabled={chat.isSending}
              onClick={startNewConversation}
              aria-label={t('sidepanel.aiAssistant.newConversation')}
              title={t('sidepanel.aiAssistant.newConversation')}
            >
              <MessageSquarePlusIcon aria-hidden />
              {t('sidepanel.aiAssistant.newConversation')}
            </Button>
          )}
        </div>
      )}

      <Layout.Content className="relative">
        <div
          ref={refScroll}
          className="flex h-full flex-col gap-4 overflow-y-auto pb-2"
          aria-live="polite"
          onScroll={handleScroll}
          data-testid="ai-assistant-scroll"
        >
          {chat.isLoadingHistory && (
            <div className="flex flex-col gap-3" aria-busy>
              <Shimmer className="ml-auto h-9 w-2/3 rounded-xl" />
              <Shimmer className="h-16 w-full rounded-xl" />
            </div>
          )}

          {chat.isMissingConversation && chat.entries.length === 0 && (
            <p
              role="status"
              className="flex items-start gap-2 rounded-xl border border-amber-400/40 bg-amber-500/10 px-3 py-2 text-sm text-amber-800 dark:text-amber-200"
            >
              <CircleAlertIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
              {t('sidepanel.aiAssistant.conversationMissing')}
            </p>
          )}

          {!chat.isLoadingHistory && chat.entries.length === 0 && (
            <EmptyIntro
              onPick={(prompt) => void submit(prompt)}
              disabled={chat.isSending}
            />
          )}

          {chat.entries.map((entry) => (
            <div key={entry.id} data-entry-id={entry.id}>
              <MessageBubble
                entry={entry}
                onRetry={handleRetry}
                retryDisabled={chat.isSending}
              />
            </div>
          ))}
        </div>

        {isAwayFromBottom && chat.entries.length > 0 && (
          <Button
            size="xs"
            buttonColor="secondary"
            className="absolute bottom-3 left-1/2 -translate-x-1/2 shadow-md"
            onClick={jumpToLatest}
          >
            <ArrowDownIcon aria-hidden />
            {t('sidepanel.aiAssistant.jumpToLatest')}
          </Button>
        )}
      </Layout.Content>

      <PendingDock
        actions={pending}
        onDecide={handleDecide}
        disabled={chat.isSending}
      />

      <Layout.Cta className="gap-2 border-t pt-3">
        <label htmlFor={inputId} className="sr-only">
          {t('sidepanel.aiAssistant.inputLabel')}
        </label>
        <div className="flex items-end gap-2">
          <TextArea
            id={inputId}
            ref={refInput}
            rows={2}
            maxLength={MAX_LENGTH}
            value={draft}
            disabled={chat.isLoadingHistory}
            placeholder={t('sidepanel.aiAssistant.inputPlaceholder')}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={handleKeyDown}
            className="max-h-40 min-h-[44px] resize-none"
          />
          <Button
            size="icon"
            disabled={!canSend}
            onClick={() => void submit(draft)}
            aria-label={t('sidepanel.aiAssistant.send')}
            title={t('sidepanel.aiAssistant.send')}
          >
            <SendHorizontalIcon aria-hidden />
          </Button>
        </div>
        <p className="flex justify-between text-xs text-muted-foreground">
          <span>{t('sidepanel.aiAssistant.inputHint')}</span>
          {draft.length >= COUNTER_FROM && (
            <span>
              {draft.length}/{MAX_LENGTH}
            </span>
          )}
        </p>
      </Layout.Cta>
    </>
  );
}
