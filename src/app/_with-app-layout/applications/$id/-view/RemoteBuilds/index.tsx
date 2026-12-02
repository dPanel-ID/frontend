import { useEffect } from 'react';

import {
  ExternalLinkIcon,
  GitCommitHorizontalIcon,
  GithubIcon,
  RefreshCwIcon,
} from 'lucide-react';

import { useDevetekLocale, useDevetekTranslations } from '@/services/i18n';

import { getDistanceFromNow } from '@/shared/libs/browser/date';
import { Button } from '@/shared/presentation/atoms/ButtonV2';
import SpinnerOverlay from '@/shared/presentation/atoms/SpinnerOverlay';
import { StatusPill } from '@/shared/presentation/molecules/StatusPill';
import { FailedState } from '@/widgets/failed-state';

import {
  REMOTE_BUILD_HANDOFF_TONE,
  REMOTE_BUILD_STATUS_TONE,
  isBuildSettingsHidden,
  toRemoteBuildList,
} from '../../-lib/build-location';
import type { RemoteBuildView } from '../../-lib/build-location';
import { useRemoteBuilds } from '../../-model/build-settings';
import { useSubscribe } from '../../-model/events';
import { Section } from '../tabs/OverviewTab/_Partials';

/** How often the list is re-read while a build is still moving. */
export const REMOTE_BUILDS_POLL_MS = 10_000;

/**
 * The application's latest builds on GitHub Actions: how each went, what the
 * deploy did with it, and the way to the run on GitHub. Shown only once the
 * application has such a build: an application that builds on its server has
 * nothing to show here, and a dPanel without the feature answers 404.
 */
export default function RemoteBuilds(props: { applicationId: string }) {
  const { applicationId } = props;
  const t = useDevetekTranslations('page.applicationDetail.remoteBuilds');

  const [response, refresh] = useRemoteBuilds(applicationId);

  const builds =
    response.$status === 'success'
      ? toRemoteBuildList(response)
      : response.$status === 'loading' && response.prevData
        ? toRemoteBuildList(response.prevData)
        : undefined;
  const active = builds?.some((build) => build.active) ?? false;

  // Re-reads only while a build is still moving, keeping the list on screen.
  useEffect(() => {
    if (!active) return undefined;
    const interval = window.setInterval(() => {
      refresh({ abortInFlight: false, background: true });
    }, REMOTE_BUILDS_POLL_MS);
    return () => window.clearInterval(interval);
  }, [active, refresh]);

  useSubscribe('@applications::detail/deployment-history-refresh', () =>
    refresh({ abortInFlight: false }),
  );

  if (response.$status === 'failed') {
    if (isBuildSettingsHidden(response)) return null;
    return (
      <FailedState.BannerRetryable
        classNameWrapper="rounded-2xl"
        onClickRetry={() => refresh()}
      />
    );
  }

  if (!builds || builds.length === 0) return null;

  return (
    <Section
      icon={GithubIcon}
      title={t('title')}
      description={t('description')}
      action={
        <Button
          size="icon-sm"
          buttonStyle="outline"
          buttonColor="secondary"
          aria-label={t('refresh')}
          title={t('refresh')}
          onClick={() => refresh()}
        >
          <RefreshCwIcon />
        </Button>
      }
    >
      <SpinnerOverlay loading={response.$status === 'loading'}>
        <ul className="flex flex-col gap-2" aria-label={t('title')}>
          {builds.map((build) => (
            <RemoteBuildRow key={build.id} build={build} />
          ))}
        </ul>
      </SpinnerOverlay>
    </Section>
  );
}

export function RemoteBuildRow(props: { build: RemoteBuildView }) {
  const { build } = props;
  const t = useDevetekTranslations('page.applicationDetail.remoteBuilds');
  const locale = useDevetekLocale();
  const at = build.at ? new Date(build.at) : null;
  const when = at && !Number.isNaN(at.getTime()) ? at : null;

  return (
    <li className="flex flex-col gap-2 rounded-xl border bg-background/60 p-3">
      <div className="flex flex-wrap items-center gap-2">
        <StatusPill
          tone={REMOTE_BUILD_STATUS_TONE[build.status]}
          label={t(`status.${build.status}`)}
          pulse={build.active}
        />
        {build.handoff !== 'pending' &&
          !(
            build.handoff === 'superseded' && build.status === 'superseded'
          ) && (
            <StatusPill
              tone={REMOTE_BUILD_HANDOFF_TONE[build.handoff]}
              label={t(`handoff.${build.handoff}`)}
            />
          )}
        {build.shortCommit && (
          <span className="inline-flex items-center gap-1 font-mono text-xs text-muted-foreground">
            <GitCommitHorizontalIcon className="size-3.5" aria-hidden />
            <span title={build.commit}>{build.shortCommit}</span>
            {build.ref && <span className="truncate">({build.ref})</span>}
          </span>
        )}
        {when && (
          <time
            dateTime={when.toISOString()}
            title={when.toLocaleString(locale)}
            className="ml-auto text-xs text-muted-foreground"
          >
            {getDistanceFromNow(when, locale)}
          </time>
        )}
      </div>

      {build.message && (
        <p className="text-sm leading-relaxed">{build.message}</p>
      )}

      {build.errorCode && build.errorCode !== 'superseded' && (
        <p className="text-xs leading-relaxed text-muted-foreground">
          {t(`errorHint.${build.errorCode}`)}
        </p>
      )}

      <dl className="grid gap-x-4 gap-y-1 text-xs sm:grid-cols-[auto_minmax(0,1fr)]">
        {build.targetKey && (
          <>
            <dt className="text-muted-foreground">{t('target')}</dt>
            <dd className="min-w-0 break-all font-mono">{build.targetKey}</dd>
          </>
        )}
        {build.runnerLabels.length > 0 && (
          <>
            <dt className="text-muted-foreground">{t('runner')}</dt>
            <dd className="min-w-0 break-all font-mono">
              {build.runnerLabels.join(', ')}
            </dd>
          </>
        )}
        {build.sizeBytes != null && (
          <>
            <dt className="text-muted-foreground">{t('size')}</dt>
            <dd className="font-mono">
              {t('sizeMb', {
                size: (build.sizeBytes / 1024 / 1024).toFixed(1),
              })}
            </dd>
          </>
        )}
        {build.failedStep && (
          <>
            <dt className="text-muted-foreground">{t('failedStep')}</dt>
            <dd className="min-w-0 break-words font-semibold text-red-700 dark:text-red-300">
              {build.failedStep}
            </dd>
          </>
        )}
      </dl>

      {build.logTail && (
        <details className="group rounded-lg border">
          <summary className="cursor-pointer rounded-lg px-3 py-2 text-xs font-semibold focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-sky-400/50">
            {t('logTail')}
          </summary>
          <pre className="max-h-64 overflow-auto border-t bg-neutral-950 p-3 font-mono text-[11px] leading-relaxed whitespace-pre-wrap break-all text-neutral-100">
            {build.logTail}
          </pre>
        </details>
      )}

      {build.runUrl && (
        <a
          href={build.runUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex w-fit items-center gap-1.5 rounded-md text-xs font-semibold text-sky-700 underline-offset-2 hover:underline focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-sky-400/50 dark:text-sky-300"
        >
          <ExternalLinkIcon className="size-3.5" aria-hidden />
          {t('openRun')}
        </a>
      )}
    </li>
  );
}
