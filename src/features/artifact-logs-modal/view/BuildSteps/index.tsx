import { useState } from 'react';

import {
  CheckCircle2Icon,
  ChevronRightIcon,
  CircleDashedIcon,
  CircleMinusIcon,
  ExternalLinkIcon,
  GithubIcon,
  InfoIcon,
  LoaderCircleIcon,
  ServerIcon,
  XCircleIcon,
} from 'lucide-react';

import { useDevetekTranslations } from '@/services/i18n';

import type {
  RemoteBuildDeployView,
  RemoteBuildView,
} from '@/entities/remote-build/rules';

import type {
  BuildProgressStatusV1,
  BuildProgressV1,
  BuildStageV1,
} from '@/shared/api/-dtos/application';
import { cn } from '@/shared/libs/tailwind/cn';
import {
  DataPanelRetry,
  DataPanelState,
} from '@/shared/presentation/organisms/DataPanel';

import { githubPhaseStatus } from '../../lib/describe-build';
import {
  buildStepNumber,
  elapsedMs,
  focusStage,
  formatBuildDuration,
  ranSteps,
  runElapsedMs,
} from '../../lib/describe-progress';

interface BuildStepsProps {
  progress: BuildProgressV1 | undefined;
  progressFailed: boolean;
  onRetry: () => void;
  /** The build made on GitHub Actions for this server, if there is one. */
  remote: RemoteBuildView | null;
  /** What that build meant for this server. */
  handoff: RemoteBuildDeployView | null;
  nowMs: number;
}

/**
 * Where a build is, phase by phase. A build made on GitHub Actions starts
 * with that phase; the server's own stages follow.
 */
export default function BuildSteps(props: BuildStepsProps) {
  const { handoff, nowMs, onRetry, progress, progressFailed, remote } = props;
  const t = useDevetekTranslations(
    'page.applicationDetail.releases.buildProgress',
  );
  const td = useDevetekTranslations(
    'page.applicationDetail.releases.buildDetails',
  );

  // A stage opens by itself when it needs attention, until the reader decides.
  const [toggled, setToggled] = useState<Record<string, boolean>>({});

  const serverBody = (() => {
    if (progressFailed && !progress) {
      return (
        <DataPanelState
          state="failed"
          title={td('failed')}
          action={<DataPanelRetry onClick={onRetry} />}
        />
      );
    }
    if (!progress) {
      return <DataPanelState state="loading" title={t('loading')} />;
    }
    return null;
  })();

  const stageTitle = (stage: BuildStageV1) =>
    stage.kind === 'build_step'
      ? stage.name || t('buildStep', { number: buildStepNumber(stage) })
      : t(`stages.${stage.kind}`);

  const stages = progress
    ? // A stage where every task was skipped did nothing worth a row.
      progress.stages.filter((stage) => stage.status !== 'skipped')
    : [];
  const focus = progress ? focusStage(progress) : undefined;
  const serverMs = progress ? runElapsedMs(progress.stages, nowMs) : 0;
  // Between two steps a running build has no stage in progress.
  const summary = !progress
    ? ''
    : progress.status === 'running'
      ? focus
        ? t('summaryRunning', { stage: stageTitle(focus) })
        : t('summary.running')
      : progress.status === 'failed'
        ? focus
          ? t('summaryFailed', { stage: stageTitle(focus) })
          : t('summary.failed')
        : progress.status === 'succeeded'
          ? t('summary.done')
          : '';

  const note = remote ? remoteNote(remote, handoff) : null;

  return (
    <section className="overflow-hidden rounded-2xl border bg-card">
      {remote && (
        <>
          <PhaseHeading icon={GithubIcon} title={td('timeline.github')} />
          <GithubPhase remote={remote} />
          <PhaseHeading icon={ServerIcon} title={td('timeline.server')} />
          {note && (
            <p
              className={cn(
                'flex items-start gap-2 border-b px-4 py-2.5 text-xs leading-relaxed',
                note.tone === 'info' &&
                  'bg-sky-500/5 text-sky-800 dark:text-sky-200',
                note.tone === 'warning' &&
                  'bg-amber-500/5 text-amber-800 dark:text-amber-200',
                note.tone === 'danger' &&
                  'bg-red-500/5 text-red-800 dark:text-red-200',
              )}
            >
              <InfoIcon aria-hidden className="mt-0.5 size-3.5 shrink-0" />
              {td(`timeline.${note.key}`)}
            </p>
          )}
        </>
      )}

      {serverBody ??
        (stages.length === 0 ? (
          <DataPanelState
            state={progress?.status === 'waiting' ? 'loading' : 'empty'}
            title={progress?.status === 'waiting' ? t('waiting') : t('none')}
          />
        ) : (
          <>
            {summary && (
              <div className="flex items-center gap-2 border-b px-4 py-2.5 text-sm">
                <StatusIcon status={progress?.status ?? 'none'} />
                <span className="font-semibold">{summary}</span>
                <span className="ml-auto font-mono text-xs text-muted-foreground tabular-nums">
                  {formatBuildDuration(serverMs)}
                </span>
              </div>
            )}
            <ol aria-label={td('timeline.server')}>
              {stages.map((stage) => {
                const ran = ranSteps(stage);
                const skipped = stage.steps.length - ran.length;
                const expanded =
                  toggled[stage.key] ??
                  (stage.status === 'running' || stage.status === 'failed');

                return (
                  <li key={stage.key} className="border-b last:border-b-0">
                    <button
                      type="button"
                      aria-expanded={expanded}
                      onClick={() =>
                        setToggled((current) => ({
                          ...current,
                          [stage.key]: !expanded,
                        }))
                      }
                      className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-sky-500/5 focus-visible:bg-sky-500/10 focus-visible:outline-none"
                    >
                      <ChevronRightIcon
                        aria-hidden
                        className={cn(
                          'size-4 shrink-0 text-muted-foreground transition-transform',
                          expanded && 'rotate-90',
                        )}
                      />
                      <StatusIcon status={stage.status} />
                      <span
                        className="min-w-0 flex-1 truncate text-sm font-medium"
                        title={stageTitle(stage)}
                      >
                        {stageTitle(stage)}
                      </span>
                      <span className="hidden shrink-0 text-xs text-muted-foreground sm:inline">
                        {t('stepCount', { count: ran.length })}
                      </span>
                      <span className="w-16 shrink-0 text-right font-mono text-xs text-muted-foreground tabular-nums">
                        {formatBuildDuration(elapsedMs(stage, nowMs))}
                      </span>
                    </button>

                    {expanded && (
                      <ul className="border-t bg-background/40 py-1">
                        {ran.map((step, index) => (
                          <li
                            key={`${index}:${step.name}`}
                            className="flex items-center gap-3 py-1.5 pr-4 pl-11"
                          >
                            <StatusIcon status={step.status} size="sm" />
                            <span
                              className={cn(
                                'min-w-0 flex-1 truncate font-mono text-xs',
                                step.status === 'failed' &&
                                  'text-red-600 dark:text-red-300',
                              )}
                              title={step.name}
                            >
                              {step.name}
                            </span>
                            <span className="w-16 shrink-0 text-right font-mono text-xs text-muted-foreground tabular-nums">
                              {formatBuildDuration(elapsedMs(step, nowMs))}
                            </span>
                          </li>
                        ))}
                        {skipped > 0 && (
                          <li className="py-1.5 pr-4 pl-11 text-xs text-muted-foreground">
                            {t('skippedCount', { count: skipped })}
                          </li>
                        )}
                        {stage.status === 'running' &&
                          stage.kind === 'build_step' && (
                            <li className="py-1.5 pr-4 pl-11 text-xs text-muted-foreground">
                              {t('outputAfterStep')}
                            </li>
                          )}
                      </ul>
                    )}
                  </li>
                );
              })}
            </ol>
          </>
        ))}
    </section>
  );
}

/** What the server did with the build made on GitHub Actions. */
function remoteNote(
  remote: RemoteBuildView,
  handoff: RemoteBuildDeployView | null,
): { key: string; tone: 'info' | 'warning' | 'danger' } | null {
  switch (handoff?.handoff) {
    case 'prebuilt':
      return { key: 'prebuilt', tone: 'info' };
    case 'server':
      return { key: 'fallback', tone: 'warning' };
    case 'stopped':
      return { key: 'stopped', tone: 'danger' };
    case 'superseded':
      return null;
    default:
      return remote.active || remote.status === 'succeeded'
        ? { key: 'waiting', tone: 'info' }
        : null;
  }
}

function PhaseHeading(props: { icon: typeof GithubIcon; title: string }) {
  const { icon: Icon, title } = props;

  return (
    <h4 className="flex items-center gap-2 border-b bg-muted/40 px-4 py-1.5 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
      <Icon aria-hidden className="size-3.5" />
      {title}
    </h4>
  );
}

/** The build on GitHub Actions as one phase, with the way to its run. */
function GithubPhase(props: { remote: RemoteBuildView }) {
  const { remote } = props;
  const td = useDevetekTranslations(
    'page.applicationDetail.releases.buildDetails',
  );
  const tr = useDevetekTranslations('page.applicationDetail.remoteBuilds');

  return (
    <div className="flex items-center gap-3 border-b px-4 py-3">
      <span aria-hidden className="size-4 shrink-0" />
      <StatusIcon status={githubPhaseStatus(remote)} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">
          {td('timeline.github')}
        </span>
        <span className="block truncate text-xs text-muted-foreground">
          {tr(`status.${remote.status}`)}
          {remote.runnerLabels.length > 0 &&
            ` · ${remote.runnerLabels.join(', ')}`}
        </span>
      </span>
      {remote.runUrl && (
        <a
          href={remote.runUrl}
          target="_blank"
          rel="noreferrer"
          aria-label={tr('openRun')}
          title={tr('openRun')}
          className="grid size-8 shrink-0 place-items-center rounded-lg border text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-sky-400/50 focus-visible:outline-none"
        >
          <ExternalLinkIcon className="size-3.5" />
        </a>
      )}
      <span className="w-16 shrink-0 text-right font-mono text-xs text-muted-foreground tabular-nums">
        {remote.githubSeconds != null
          ? formatBuildDuration(remote.githubSeconds * 1000)
          : ''}
      </span>
    </div>
  );
}

function StatusIcon(props: {
  status: BuildProgressStatusV1;
  size?: 'sm' | 'md';
}) {
  const { size = 'md', status } = props;
  const className = size === 'sm' ? 'size-3.5 shrink-0' : 'size-4 shrink-0';

  switch (status) {
    case 'succeeded':
      return (
        <CheckCircle2Icon
          aria-hidden
          className={cn(className, 'text-emerald-500')}
        />
      );
    case 'failed':
      return (
        <XCircleIcon aria-hidden className={cn(className, 'text-red-500')} />
      );
    case 'running':
      return (
        <LoaderCircleIcon
          aria-hidden
          className={cn(className, 'animate-spin text-sky-500')}
        />
      );
    case 'skipped':
      return (
        <CircleMinusIcon
          aria-hidden
          className={cn(className, 'text-muted-foreground')}
        />
      );
    default:
      return (
        <CircleDashedIcon
          aria-hidden
          className={cn(className, 'text-muted-foreground')}
        />
      );
  }
}
