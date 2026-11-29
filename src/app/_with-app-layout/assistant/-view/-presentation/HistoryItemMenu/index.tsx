import { MoreHorizontalIcon, Trash2Icon } from 'lucide-react';

import { useDevetekTranslations } from '@/services/i18n';

import { cn } from '@/shared/libs/tailwind/cn';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/shared/presentation/atoms/DropdownMenu';

interface Props {
  title: string;
  isDeleting: boolean;
  onDelete: () => void;
  className?: string;
}

/**
 * The "more" menu of one history row. Shown on hover and focus with a
 * pointer; always shown on phones and touch screens, which cannot hover.
 */
export function HistoryItemMenu(props: Props) {
  const { title, isDeleting, onDelete, className } = props;

  const t = useDevetekTranslations();
  const label = t('page.assistant.history.moreActions', { title });

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={label}
          title={label}
          className={cn(
            'inline-flex size-7 items-center justify-center rounded-md text-muted-foreground transition-[color,background-color,opacity]',
            'hover:bg-border/40 hover:text-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary/35',
            'opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100 data-[state=open]:opacity-100',
            'max-md:opacity-100 pointer-coarse:opacity-100',
            className,
          )}
          data-testid="assistant-history-item-menu"
        >
          <MoreHorizontalIcon className="size-4" aria-hidden />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem
          variant="destructive"
          disabled={isDeleting}
          onSelect={onDelete}
        >
          <Trash2Icon aria-hidden />
          {t('page.assistant.history.delete.menuItem')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
