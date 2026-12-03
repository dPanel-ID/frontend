import type { ReactNode } from 'react';

import { ExternalLinkIcon, GithubIcon, RecycleIcon } from 'lucide-react';

import { useDevetekTranslations } from '@/services/i18n';

import {
  REMOTE_BUILD_STATUS_TONE,
  splitDuration,
} from '@/entities/remote-build/lib/view';
import type {
  RemoteBuildDeployView,
  RemoteBuildView,
} from '@/entities/remote-build/rules';

import { cn } from '@/shared/libs/tailwind/cn';
import Shimmer from '@/shared/presentation/atoms/Shimmer';
import { StatusPill } from '@/shared/presentation/molecules/StatusPill';
import {
  DataPanelRetry,
  DataPanelState,
} from '@/shared/presentation/organisms/DataPanel';
import { FLOW_ACCENTS } from '@/shared/presentation/organisms/FlowHero';

import { formatBuildDuration } from '../lib/describe-progress';
import type { RemoteBuildsState } from '../model/use-build-details';

interface BuildSectionProps {
  remote: RemoteBuildsState;
  /** The build made for the server being looked at. */
  build: RemoteBuildView | null;
  /** What that build meant for the server being looked at. */
  handoff: RemoteBuildDeployView | null;
  /** The server's name, or its ID, for a build made on the server. */
  serverLabel: string;
  buildSeconds?: number;
  onRetry: () => void;
}

/**
 * The same facts for every build, whichever place it ran: what it was
 * built for, where, how long it took and how big it is. Facts that do not
 * apply are left out rather than shown empty.
 */
export default function BuildSection(props: BuildSectionProps) {
  const { build, buildSeconds, handoff, onRetry, remote, serverLabel } = props;
  const td = useDevetekTranslations(
    'page.applicationDetail.releases.buildDetails',
  );

  return (
    <section
      aria-labelledby="build-details-build"
      className="flex flex-col gap-3 rounded-xl border bg-background/40 p-4"
    >
      <div className="flex items-center justify-between gap-2">
        <h3 id="build-details-build" className="text-sm font-bold">
          {td('build.title')}
        </h3>
        {build && <RemoteStatus build={build} />}
      </div>

      {remote.status === 'loading' ? (
        <FieldsShimmer />
      ) : remote.status === 'failed' ? (
        <DataPanelState
          state="failed"
          title={td('failed')}
          action={<DataPanelRetry onClick={onRetry} />}
        />
      ) : build ? (
        <RemoteFields
          build={build}
          handoff={handoff}
          platforms={remote.builds.length}
        />
      ) : (
        <Fields>
          {serverLabel && (
            <Field label={td('build.where')}>{serverLabel}</Field>
          )}
          {buildSeconds != null && buildSeconds > 0 && (
            <Field label={td('build.time')} mono>
              {formatBuildDuration(buildSeconds * 1000)}
            </Field>
          )}
        </Fields>
      )}
    </section>
  );
}

function RemoteStatus(props: { build: RemoteBuildView }) {
  const { build } = props;
  const tr = useDevetekTranslations('page.applicationDetail.remoteBuilds');

  return (
    <StatusPill
      tone={REMOTE_BUILD_STATUS_TONE[build.status]}
      label={tr(`status.${build.status}`)}
      pulse={build.active}
    />
  );
}

function RemoteFields(props: {
  build: RemoteBuildView;
  handoff: RemoteBuildDeployView | null;
  platforms: number;
}) {
  const { build, handoff, platforms } = props;
  const td = useDevetekTranslations(
    'page.applicationDetail.releases.buildDetails',
  );
  const tr = useDevetekTranslations('page.applicationDetail.remoteBuilds');
  const reused = handoff
    ? handoff.reused
    : build.deploys.some((deploy) => deploy.reused);

  return (
    <div className="flex flex-col gap-3">
      <Fields>
        {build.targetKey && (
          <Field label={tr('target')} mono>
            {build.targetKey}
          </Field>
        )}
        {build.runnerLabels.length > 0 && (
          <Field label={td('build.where')} mono>
            {build.runnerLabels.join(', ')}
          </Field>
        )}
        {build.githubSeconds != null && (
          <Field label={tr('githubTime')} mono>
            {build.githubSeconds >= 60
              ? tr('duration.minutes', splitDuration(build.githubSeconds))
              : tr('duration.seconds', { seconds: build.githubSeconds })}
          </Field>
        )}
        {build.sizeBytes != null && (
          <Field label={tr('size')} mono>
            {tr('sizeMb', { size: (build.sizeBytes / 1024 / 1024).toFixed(1) })}
          </Field>
        )}
        {build.output && (
          <Field label={tr('output.label')}>
            {build.output.deleted ? (
              tr('output.deleted')
            ) : (
              <>
                <span className="block font-mono text-xs leading-5 break-all">
                  {build.output.asset}
                </span>
                {build.output.release && (
                  <span className="block text-xs text-muted-foreground">
                    {tr('output.inRelease', { release: build.output.release })}
                  </span>
                )}
              </>
            )}
            {build.output.leftover && (
              <span className="mt-1 block text-amber-700 dark:text-amber-300">
                {build.output.leftover}
              </span>
            )}
          </Field>
        )}
        {build.failedStep && (
          <Field label={tr('failedStep')}>
            <span className="font-semibold text-red-700 dark:text-red-300">
              {build.failedStep}
            </span>
          </Field>
        )}
      </Fields>

      {platforms > 1 && (
        <p className="text-xs text-muted-foreground">
          {td('build.platforms', { count: platforms })}.{' '}
          {td('build.platformHint')}
        </p>
      )}

      {reused && (
        <p className="flex items-start gap-2 rounded-lg border bg-card px-3 py-2 text-xs leading-relaxed">
          <RecycleIcon
            aria-hidden
            className="mt-0.5 size-3.5 shrink-0 text-muted-foreground"
          />
          {td('build.reused')}
        </p>
      )}

      {build.message && (
        <p className="text-sm leading-relaxed break-words">{build.message}</p>
      )}

      {build.rawErrorCode && build.errorCode !== 'superseded' && (
        <ReasonCode
          code={build.rawErrorCode}
          hint={build.errorCode ? tr(`errorHint.${build.errorCode}`) : ''}
        />
      )}

      {build.logTail && (
        <details className="group rounded-lg border bg-card">
          <summary
            className={cn(
              'cursor-pointer rounded-lg px-3 py-2 text-xs font-semibold',
              'focus-visible:outline-none focus-visible:ring-2',
              FLOW_ACCENTS.sky.ring,
            )}
          >
            {tr('logTail')}
          </summary>
          <pre className="max-h-64 overflow-auto rounded-b-lg border-t bg-neutral-950 p-3 font-mono text-[11px] leading-relaxed break-all whitespace-pre-wrap text-neutral-100">
            {build.logTail}
          </pre>
        </details>
      )}

      {build.runUrl && (
        <a
          href={build.runUrl}
          target="_blank"
          rel="noreferrer"
          className={cn(
            'inline-flex h-8 w-fit items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors',
            'hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2',
            FLOW_ACCENTS.sky.ring,
          )}
        >
          <GithubIcon aria-hidden className="size-3.5" />
          {tr('openRun')}
          <ExternalLinkIcon aria-hidden className="size-3.5" />
        </a>
      )}
    </div>
  );
}

/** A reason code as dPanel sent it, with the next step when known. */
export function ReasonCode(props: { code: string; hint: string }) {
  const { code, hint } = props;

  return (
    <p className="text-xs leading-relaxed text-muted-foreground">
      <code className="mr-1.5 rounded bg-muted px-1 py-0.5 font-mono text-[11px] text-primary">
        {code}
      </code>
      {hint}
    </p>
  );
}

function Fields(props: { children: ReactNode }) {
  return (
    <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 text-sm">
      {props.children}
    </dl>
  );
}

function Field(props: { label: string; mono?: boolean; children: ReactNode }) {
  const { children, label, mono } = props;

  return (
    <>
      <dt className="text-muted-foreground">{label}</dt>
      <dd
        className={cn(
          'min-w-0 break-words',
          mono && 'font-mono text-xs leading-5',
        )}
      >
        {children}
      </dd>
    </>
  );
}

function FieldsShimmer() {
  return (
    <div
      aria-hidden
      className="grid grid-cols-[6rem_minmax(0,1fr)] gap-x-4 gap-y-2.5"
    >
      {[0, 1, 2].map((row) => (
        <div key={row} className="contents">
          <Shimmer className="h-4 w-20" />
          <Shimmer className="h-4 w-[70%]" />
        </div>
      ))}
    </div>
  );
}
