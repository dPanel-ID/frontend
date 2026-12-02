import type { KeyboardEvent, ReactNode } from 'react';

import type { LucideIcon } from 'lucide-react';

import { cn } from '@/shared/libs/tailwind/cn';
import { ChoiceTile } from '@/shared/presentation/molecules/ChoiceTile';
import { FLOW_ACCENTS } from '@/shared/presentation/organisms/FlowHero';

export interface ChoiceOption<V extends string> {
  value: V;
  icon: LucideIcon;
  title: string;
  description: string;
  disabled?: boolean;
  /** Shown under the option, for example why it is disabled. */
  note?: ReactNode;
}

const NEXT_KEYS = new Set(['ArrowDown', 'ArrowRight']);
const PREVIOUS_KEYS = new Set(['ArrowUp', 'ArrowLeft']);

/**
 * A radio group of choice cards. One card is in the tab order (the chosen
 * one, else the first that can be chosen); the arrow keys move to and choose
 * the next card that is not disabled, as a native radio group does.
 */
export function ChoiceGroup<V extends string>(props: {
  labelledBy: string;
  describedBy?: string;
  value: V;
  options: Array<ChoiceOption<V>>;
  onChange: (value: V) => void;
  columns?: 1 | 2;
}) {
  const {
    columns = 2,
    describedBy,
    labelledBy,
    onChange,
    options,
    value,
  } = props;
  const enabled = options.filter((option) => !option.disabled);
  const focusable =
    enabled.find((option) => option.value === value)?.value ??
    enabled[0]?.value;

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = NEXT_KEYS.has(event.key)
      ? 1
      : PREVIOUS_KEYS.has(event.key)
        ? -1
        : 0;
    if (step === 0 || enabled.length === 0) return;
    event.preventDefault();

    const index = enabled.findIndex((option) => option.value === value);
    const next = enabled[(index + step + enabled.length) % enabled.length];
    if (!next) return;
    onChange(next.value);

    const radio = event.currentTarget.querySelector<HTMLButtonElement>(
      `[data-value="${next.value}"] [role="radio"]`,
    );
    radio?.focus();
  };

  return (
    <div
      role="radiogroup"
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      onKeyDown={handleKeyDown}
      className={cn('grid gap-2', columns === 2 && 'sm:grid-cols-2')}
    >
      {options.map((option) => {
        const Icon = option.icon;
        const selected = option.value === value;

        return (
          <div
            key={option.value}
            data-value={option.value}
            className="flex min-w-0 flex-col gap-1.5"
          >
            <ChoiceTile
              accent="sky"
              selected={selected}
              disabled={option.disabled}
              tabIndex={option.value === focusable ? 0 : -1}
              onSelect={() => {
                if (!selected) onChange(option.value);
              }}
              wrapText
              className="h-full items-start"
              leading={
                <span
                  aria-hidden
                  className={cn(
                    'flex size-9 items-center justify-center rounded-lg border',
                    selected ? FLOW_ACCENTS.sky.icon : 'bg-background/60',
                  )}
                >
                  <Icon className="size-4" />
                </span>
              }
              title={option.title}
              subtitle={option.description}
            />
            {option.note}
          </div>
        );
      })}
    </div>
  );
}
