import { ArrowLeftIcon, HistoryIcon } from 'lucide-react';

import { useDevetekTranslations } from '@/services/i18n';

import { AssistantChat } from '@/features/ai-assistant';

import { cn } from '@/shared/libs/tailwind/cn';
import { Button } from '@/shared/presentation/atoms/ButtonV2';

interface Props {
  className?: string;
  historyPaneId: string;
  isHistoryOpen: boolean;
  onToggleHistory: () => void;
  /** The title of the open conversation; empty for a new one. */
  title: string;
  chatKey: string;
  conversationId: string | null;
  onConversationChange: (conversationId: string | null) => void;
  onTurnSettled: () => void;
}

/**
 * The open conversation: the same chat as the "Ask dPanel" drawer, with its
 * approval dock, "Jump to latest" and composer, in the page's main pane.
 */
export default function ConversationPane(props: Props) {
  const {
    className,
    historyPaneId,
    isHistoryOpen,
    onToggleHistory,
    title,
    chatKey,
    conversationId,
    onConversationChange,
    onTurnSettled,
  } = props;

  const t = useDevetekTranslations();

  const toggleLabel = isHistoryOpen
    ? t('page.assistant.conversation.hideHistory')
    : t('page.assistant.conversation.showHistory');

  return (
    <section
      aria-label={t('page.assistant.conversation.label')}
      className={cn(
        'min-h-0 flex-col overflow-hidden rounded-2xl border bg-card',
        className,
      )}
    >
      <header className="flex min-h-12 items-center gap-2 border-b px-4 py-2">
        <Button
          size="xs"
          buttonColor="secondary"
          buttonStyle="outline"
          className="md:hidden"
          onClick={onToggleHistory}
          aria-expanded={isHistoryOpen}
          aria-controls={historyPaneId}
          aria-label={toggleLabel}
          title={toggleLabel}
        >
          {isHistoryOpen ? (
            <ArrowLeftIcon aria-hidden />
          ) : (
            <HistoryIcon aria-hidden />
          )}
          {toggleLabel}
        </Button>
        <h2 className="min-w-0 truncate text-sm font-bold">
          {title || t('page.assistant.conversation.newTitle')}
        </h2>
      </header>

      <div className="relative flex min-h-0 grow flex-col pt-3">
        <AssistantChat
          key={chatKey}
          conversationId={conversationId}
          onConversationChange={onConversationChange}
          onTurnSettled={onTurnSettled}
          hideNewConversation
        />
      </div>
    </section>
  );
}
