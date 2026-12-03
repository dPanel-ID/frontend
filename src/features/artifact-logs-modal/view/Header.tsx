import type { ElementType, ReactNode } from 'react';

import * as DialogPrimitive from '@radix-ui/react-dialog';
import {
  CheckIcon,
  ClockIcon,
  CopyIcon,
  GitBranchIcon,
  GitCommitHorizontalIcon,
  GithubIcon,
  ScrollTextIcon,
  ServerIcon,
  XIcon,
} from 'lucide-react';

import { useDevetekTranslations } from '@/services/i18n';

import type { BuildPlace } from '@/entities/remote-build/rules';

import { cn } from '@/shared/libs/tailwind/cn';
import { Button } from '@/shared/presentation/atoms/ButtonV2';
import Shimmer from '@/shared/presentation/atoms/Shimmer';
import { StatusPill } from '@/shared/presentation/molecules/StatusPill';
import { FLOW_ACCENTS } from '@/shared/presentation/organisms/FlowHero';

import { OVERALL_STATUS_TONE } from '../lib/describe-build';
import type { OverallStatus } from '../lib/describe-build';
import { formatBuildDuration } from '../lib/describe-progress';
import { useCopyText } from '../model/use-copy-text';

export const BUILD_PLACE_ICON: Record<BuildPlace, ElementType> = {
  server: ServerIcon,
  github_actions: GithubIcon,
};

interface HeaderProps {
  commitHead: string;
  branch?: string;
  /** Null while it is not known yet. */
  place: BuildPlace | null;
  /** True when where it ran cannot be told at all. */
  placeUnknown: boolean;
  status: OverallStatus;
  totalMs: number;
}

/** What the build is, at a glance: commit, branch, where, how and how long. */
export default function Header(props: HeaderProps) {
  const { branch, commitHead, place, placeUnknown, status, totalMs } = props;
  const t = useDevetekTranslations('page.applicationDetail.releases');
  const td = useDevetekTranslations(
    'page.applicationDetail.releases.buildDetails',
  );
  const { copied, copy } = useCopyText();
  const PlaceIcon = place ? BUILD_PLACE_ICON[place] : null;

  return (
    <header className="relative shrink-0 border-b">
      <div
        aria-hidden
        className={cn(
          'pointer-events-none absolute inset-0',
          FLOW_ACCENTS.sky.glow,
        )}
      />
      <div className="relative flex items-start gap-3 p-4 sm:px-6 sm:py-5">
        <span
          aria-hidden
          className={cn(
            'hidden size-11 shrink-0 place-items-center rounded-xl border sm:grid',
            FLOW_ACCENTS.sky.icon,
          )}
        >
          <ScrollTextIcon className="size-5" />
        </span>

        <div className="min-w-0 flex-1">
          <DialogPrimitive.Title className="text-lg font-bold sm:text-xl">
            {t('artifactLogsTitle')}
          </DialogPrimitive.Title>
          <DialogPrimitive.Description className="mt-0.5 text-sm text-muted-foreground">
            {t('artifactLogsDescription')}
          </DialogPrimitive.Description>

          <ul className="mt-3 flex flex-wrap items-center gap-2">
            {commitHead && (
              <Chip icon={GitCommitHorizontalIcon} label={td('commit')}>
                <span className="font-mono" title={commitHead}>
                  {commitHead.slice(0, 7)}
                </span>
                <button
                  type="button"
                  onClick={() => copy(commitHead)}
                  aria-label={td('copyCommit')}
                  title={td('copyCommit')}
                  className={cn(
                    '-mr-1 grid size-6 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground',
                    'focus-visible:outline-none focus-visible:ring-2',
                    FLOW_ACCENTS.sky.ring,
                  )}
                >
                  {copied ? (
                    <CheckIcon className="size-3.5 text-emerald-500" />
                  ) : (
                    <CopyIcon className="size-3.5" />
                  )}
                </button>
                <span role="status" aria-live="polite" className="sr-only">
                  {copied ? td('copied') : ''}
                </span>
              </Chip>
            )}

            {branch && (
              <Chip icon={GitBranchIcon} label={td('branch')}>
                <span className="max-w-48 truncate font-mono" title={branch}>
                  {branch}
                </span>
              </Chip>
            )}

            {place && PlaceIcon ? (
              <Chip icon={PlaceIcon} label={td('place')}>
                {t(`builtOn.${place}`)}
              </Chip>
            ) : (
              !placeUnknown && (
                <li aria-hidden>
                  <Shimmer className="h-7 w-40 rounded-lg" />
                </li>
              )
            )}

            <li>
              <span className="sr-only">{td('status')}: </span>
              <StatusPill
                tone={OVERALL_STATUS_TONE[status]}
                label={td(`overall.${status}`)}
                pulse={status === 'running' || status === 'waiting'}
                className="h-7"
              />
            </li>

            {totalMs > 0 && (
              <Chip icon={ClockIcon} label={td('totalTime')}>
                <span className="font-mono tabular-nums">
                  {formatBuildDuration(totalMs)}
                </span>
              </Chip>
            )}
          </ul>
        </div>

        <DialogPrimitive.Close asChild>
          <Button
            size="icon-sm"
            buttonStyle="ghost"
            buttonColor="secondary"
            aria-label={td('close')}
            title={td('close')}
            className="shrink-0"
          >
            <XIcon />
          </Button>
        </DialogPrimitive.Close>
      </div>
    </header>
  );
}

/** A neutral fact about the build, named for screen readers. */
function Chip(props: {
  icon: ElementType<{ className?: string }>;
  label: string;
  children: ReactNode;
}) {
  const { children, icon: Icon, label } = props;

  return (
    <li className="inline-flex h-7 max-w-full items-center gap-1.5 rounded-lg border bg-background/70 px-2 text-xs font-medium">
      <Icon aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
      <span className="sr-only">{label}: </span>
      {children}
    </li>
  );
}
