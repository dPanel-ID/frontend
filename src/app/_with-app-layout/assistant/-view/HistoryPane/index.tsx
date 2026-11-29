import { useState } from 'react';

import { ArrowLeftIcon, MessageSquarePlusIcon } from 'lucide-react';

import { useDevetekLocale, useDevetekTranslations } from '@/services/i18n';

import { cn } from '@/shared/libs/tailwind/cn';
import { Button } from '@/shared/presentation/atoms/ButtonV2';
import { SearchInput } from '@/shared/presentation/atoms/SearchInput';
import {
  FLOW_ACCENTS,
  flowCtaClassName,
} from '@/shared/presentation/organisms/FlowHero';

import { HistoryItemMenu } from '../-presentation/HistoryItemMenu';
import { HistoryStates } from '../-presentation/HistoryStates';
import { filterHistory, groupHistory } from '../../-lib/history';
import type { HistoryItem } from '../../-rules/history';

/** The backend lists at most this many conversations, most recent first. */
const LIST_LIMIT = 50;

export type HistoryListState =
  | { status: 'loading' }
  | { status: 'failed' }
  | { status: 'success'; items: HistoryItem[] };

interface Props {
  id: string;
  className?: string;
  list: HistoryListState;
  activeConversationId: string | null;
  onOpen: (conversationId: string) => void;
  onNew: () => void;
  onRetry: () => void;
  /** Asks to delete a conversation; `title` is the one the row shows. */
  onDelete: (item: HistoryItem, title: string) => void;
  /** The conversation being deleted right now, if any. */
  deletingId: string | null;
  /** Phones only: closes the history and shows the chat again. */
  onClose: () => void;
}

function useFormatTime() {
  const locale = useDevetekLocale();
  const timeFormat = new Intl.DateTimeFormat(locale, {
    hour: '2-digit',
    minute: '2-digit',
  });
  const dateFormat = new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  return (item: HistoryItem, isRecent: boolean) => {
    if (item.updatedAt === null) return '';
    const date = new Date(item.updatedAt);
    return isRecent ? timeFormat.format(date) : dateFormat.format(date);
  };
}

/** Past conversations of this workspace, grouped by day, with a search. */
export default function HistoryPane(props: Props) {
  const {
    id,
    className,
    list,
    activeConversationId,
    onOpen,
    onNew,
    onRetry,
    onDelete,
    deletingId,
    onClose,
  } = props;

  const t = useDevetekTranslations();
  const formatTime = useFormatTime();
  const [query, setQuery] = useState('');

  const items = list.status === 'success' ? list.items : [];
  const visible = filterHistory(items, query);
  const groups = groupHistory(visible);

  const body = (() => {
    if (list.status === 'loading') return <HistoryStates.Loading />;
    if (list.status === 'failed')
      return <HistoryStates.Failed onRetry={onRetry} />;
    if (items.length === 0) return <HistoryStates.Empty />;
    if (visible.length === 0)
      return <HistoryStates.FilteredEmpty onClear={() => setQuery('')} />;

    return (
      <div className="flex flex-col gap-4">
        {groups.map((group) => (
          <section
            key={group.key}
            aria-labelledby={`${id}-${group.key}`}
            className="flex flex-col gap-1"
          >
            <h3
              id={`${id}-${group.key}`}
              className="px-3 text-xs font-semibold text-muted-foreground"
            >
              {t(`page.assistant.history.groups.${group.key}`)}
            </h3>
            <ul className="flex flex-col gap-0.5">
              {group.items.map((item) => {
                const isActive = item.id === activeConversationId;
                const title =
                  item.title || t('page.assistant.history.untitled');
                return (
                  <li key={item.id} className="group relative">
                    <button
                      type="button"
                      onClick={() => onOpen(item.id)}
                      aria-current={isActive ? 'page' : undefined}
                      title={title}
                      className={cn(
                        // pr-10 keeps the title clear of the "more" button.
                        'flex w-full flex-col gap-0.5 rounded-lg border border-transparent py-2 pl-3 pr-10 text-left transition-colors',
                        'hover:bg-accent/20 focus-visible:outline-hidden focus-visible:ring-2',
                        FLOW_ACCENTS.sky.ring,
                        isActive && FLOW_ACCENTS.sky.selected,
                      )}
                      data-testid="assistant-history-item"
                    >
                      <span className="truncate text-sm font-medium">
                        {title}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {formatTime(item, group.key !== 'earlier')}
                      </span>
                    </button>
                    <HistoryItemMenu
                      title={title}
                      isDeleting={deletingId === item.id}
                      onDelete={() => onDelete(item, title)}
                      className="absolute right-1.5 top-1.5"
                    />
                  </li>
                );
              })}
            </ul>
          </section>
        ))}

        {items.length >= LIST_LIMIT && (
          <p className="px-3 text-xs text-muted-foreground">
            {t('page.assistant.history.limitNote', { count: LIST_LIMIT })}
          </p>
        )}
      </div>
    );
  })();

  return (
    <aside
      id={id}
      aria-label={t('page.assistant.history.title')}
      className={cn(
        'min-h-0 flex-col gap-3 rounded-2xl border bg-card p-3',
        className,
      )}
    >
      <Button
        size="xs"
        buttonColor="secondary"
        buttonStyle="outline"
        className="self-start md:hidden"
        onClick={onClose}
        aria-label={t('page.assistant.conversation.hideHistory')}
        title={t('page.assistant.conversation.hideHistory')}
      >
        <ArrowLeftIcon aria-hidden />
        {t('page.assistant.conversation.hideHistory')}
      </Button>

      <button
        type="button"
        onClick={onNew}
        className={flowCtaClassName('sky', 'w-full')}
      >
        <MessageSquarePlusIcon className="size-4" aria-hidden />
        {t('page.assistant.history.newConversation')}
      </button>

      {list.status === 'success' && items.length > 0 && (
        <SearchInput
          ariaLabel={t('page.assistant.history.searchLabel')}
          placeholder={t('page.assistant.history.searchPlaceholder')}
          value={query}
          onChange={setQuery}
          classNameWrapper="rounded-lg text-sm"
        />
      )}

      <div className="-mx-1 min-h-0 grow overflow-y-auto px-1">{body}</div>
    </aside>
  );
}
