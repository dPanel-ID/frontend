import type { LucideIcon } from 'lucide-react';
import {
  ArrowUpCircleIcon,
  MoreHorizontalIcon,
  RotateCwIcon,
  Trash2Icon,
} from 'lucide-react';

import { useDevetekTranslations } from '@/services/i18n';

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/shared/presentation/atoms/DropdownMenu';

import type {
  SharedWorkerRefusal,
  SharedWorkerRow,
} from '../../-lib/describe-shared-worker';

export interface WorkerActionHandlers {
  onRestart: (row: SharedWorkerRow) => void;
  onUpgrade: (row: SharedWorkerRow) => void;
  onRemove: (row: SharedWorkerRow) => void;
}

interface WorkerActionsProps extends WorkerActionHandlers {
  row: SharedWorkerRow;
}

/** The "more" menu of a worker row; each action is confirmed first. */
export function WorkerActions(props: WorkerActionsProps) {
  const { onRemove, onRestart, onUpgrade, row } = props;
  const t = useDevetekTranslations('page.adminWorkers');
  const label = t('actions.menu', { id: row.executorId });
  const why = (refusal: SharedWorkerRefusal | null) =>
    t(`refusals.${refusal ?? 'unknown'}`);

  return (
    <div className="flex items-center justify-end">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label={label}
            title={label}
            className="inline-flex size-8 items-center justify-center rounded-lg border bg-background/50 text-primary/65 transition-colors hover:bg-border/40 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/35"
          >
            <MoreHorizontalIcon className="size-4" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-72">
          <Item
            icon={RotateCwIcon}
            label={t('actions.restart')}
            hint={
              row.canRestart
                ? t('actions.restartHint', { id: row.executorId })
                : why(row.refusal)
            }
            disabled={!row.canRestart}
            onClick={() => onRestart(row)}
          />
          <Item
            icon={ArrowUpCircleIcon}
            label={t('actions.upgrade')}
            hint={row.canUpgrade ? t('actions.upgradeHint') : why(row.refusal)}
            disabled={!row.canUpgrade}
            onClick={() => onUpgrade(row)}
          />
          <DropdownMenuSeparator />
          <Item
            icon={Trash2Icon}
            destructive
            label={t('actions.remove')}
            hint={
              row.canRemove
                ? t('actions.removeHint')
                : why(row.removeRefusal ?? row.refusal)
            }
            disabled={!row.canRemove}
            onClick={() => onRemove(row)}
          />
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

interface ItemProps {
  icon: LucideIcon;
  label: string;
  hint: string;
  disabled: boolean;
  destructive?: boolean;
  onClick: () => void;
}

function Item(props: ItemProps) {
  const { destructive, disabled, hint, icon: Icon, label, onClick } = props;

  return (
    <DropdownMenuItem
      disabled={disabled}
      variant={destructive ? 'destructive' : undefined}
      className="items-start"
      onClick={onClick}
    >
      <Icon className="mt-0.5 size-4" />
      <span className="flex min-w-0 flex-col">
        <span>{label}</span>
        <span className="text-xs text-muted-foreground">{hint}</span>
      </span>
    </DropdownMenuItem>
  );
}
