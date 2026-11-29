import { useId } from 'react';

import { useDevetekTranslations } from '@/services/i18n';

import type { ChatAction } from '../../../rules/types';
import ActionCard from '../ActionCard';
import type { ActionCardProps } from '../ActionCard';

interface Props {
  /** Actions still waiting for a decision, oldest first. */
  actions: ChatAction[];
  onDecide: NonNullable<ActionCardProps['onDecide']>;
  disabled?: boolean;
}

/**
 * Keeps every action that still waits for a decision right above the
 * message input, so the user can approve one after another without
 * scrolling back through the conversation. Renders nothing when none wait.
 */
export default function PendingDock(props: Props) {
  const { actions, onDecide, disabled } = props;

  const t = useDevetekTranslations();
  const titleId = useId();

  if (actions.length === 0) return null;

  return (
    <section
      className="flex max-h-[40%] min-h-0 shrink-0 flex-col gap-2 border-t px-4 pt-3"
      aria-labelledby={titleId}
      data-testid="ai-assistant-pending-dock"
    >
      <h4
        id={titleId}
        className="text-sm font-medium"
        aria-live="polite"
        aria-atomic
      >
        {t('sidepanel.aiAssistant.pendingTitle', { count: actions.length })}
      </h4>
      <ul className="-mx-1 flex min-h-0 flex-col gap-2 overflow-y-auto px-1 pb-1">
        {actions.map((action) => (
          <li key={action.id}>
            <ActionCard
              action={action}
              onDecide={onDecide}
              disabled={disabled}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
