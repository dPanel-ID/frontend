import { MessagesSquareIcon, SearchXIcon } from 'lucide-react';

import { useDevetekTranslations } from '@/services/i18n';

import { cn } from '@/shared/libs/tailwind/cn';
import { Button } from '@/shared/presentation/atoms/ButtonV2';
import Shimmer from '@/shared/presentation/atoms/Shimmer';
import { FLOW_ACCENTS } from '@/shared/presentation/organisms/FlowHero';
import { FailedState } from '@/widgets/failed-state';

/** Placeholders shaped like the history rows, so nothing jumps. */
function Loading() {
  return (
    <div className="flex flex-col gap-2" aria-busy>
      <Shimmer className="ml-3 h-3 w-16" />
      {[0, 1, 2, 3, 4].map((index) => (
        <div
          key={index}
          className="flex flex-col gap-1.5 rounded-lg px-3 py-2"
          style={{ opacity: 1 - index * 0.16 }}
        >
          <Shimmer className="h-4 w-4/5" />
          <Shimmer className="h-3 w-12" />
        </div>
      ))}
    </div>
  );
}

/** No conversation yet in this workspace. */
function Empty() {
  const t = useDevetekTranslations();

  return (
    <div className="relative overflow-hidden rounded-xl border bg-background">
      <div
        className={cn(
          'pointer-events-none absolute inset-0',
          FLOW_ACCENTS.sky.glow,
        )}
      />
      <div className="relative flex flex-col items-center gap-2 px-4 py-6 text-center">
        <span
          className={cn(
            'flex size-10 items-center justify-center rounded-xl border',
            FLOW_ACCENTS.sky.icon,
          )}
        >
          <MessagesSquareIcon className="size-5" aria-hidden />
        </span>
        <h3 className="text-sm font-bold">
          {t('page.assistant.history.emptyTitle')}
        </h3>
        <p className="text-xs text-muted-foreground">
          {t('page.assistant.history.emptyBody')}
        </p>
      </div>
    </div>
  );
}

/** The search hides every conversation. */
function FilteredEmpty(props: { onClear: () => void }) {
  const t = useDevetekTranslations();

  return (
    <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed px-4 py-6 text-center">
      <span className="flex size-10 items-center justify-center rounded-xl border bg-background text-muted-foreground">
        <SearchXIcon className="size-5" aria-hidden />
      </span>
      <h3 className="text-sm font-bold">
        {t('page.assistant.history.filteredTitle')}
      </h3>
      <p className="text-xs text-muted-foreground">
        {t('page.assistant.history.filteredBody')}
      </p>
      <Button
        buttonStyle="outline"
        buttonColor="secondary"
        size="sm"
        onClick={props.onClear}
      >
        {t('page.assistant.history.clearSearch')}
      </Button>
    </div>
  );
}

/** The list could not be loaded; the chat itself stays usable. */
function Failed(props: { onRetry: () => void }) {
  return (
    <div className="relative">
      <div className="opacity-40">
        <Loading />
      </div>
      <div className="absolute inset-x-0 top-4 flex justify-center">
        <FailedState.WallCentered.Retryable
          withCard
          classNameWrapper="min-w-0 px-3 shadow-md"
          onClickRetry={props.onRetry}
        />
      </div>
    </div>
  );
}

export const HistoryStates = { Loading, Empty, FilteredEmpty, Failed };
