import { useRef, useState } from 'react';

import * as DialogPrimitive from '@radix-ui/react-dialog';
import { ExternalLinkIcon, ListChecksIcon, ScrollTextIcon } from 'lucide-react';

import { useDevetekTranslations } from '@/services/i18n';

import { cn } from '@/shared/libs/tailwind/cn';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/shared/presentation/atoms/Tabs';

import {
  handoffFor,
  overallStatus,
  pickRemoteBuild,
  toDeployRows,
  totalBuildMs,
} from '../lib/describe-build';
import { useBuildDetails } from '../model/use-build-details';
import { useTickingNow } from '../model/use-ticking-now';
import type { ArtifactLogsModalProps } from '../rules/types';

import BuildLogOutput from './BuildLogOutput';
import BuildSection from './BuildSection';
import BuildSteps from './BuildSteps';
import DeploysSection from './DeploysSection';
import Header from './Header';

type BuildLogView = 'steps' | 'output';

/**
 * Everything about one build in one place, wherever it ran: what it is,
 * where and how it was built, how each deploy went, its steps and what it
 * printed. A build made on GitHub Actions and one made on the server read
 * the same way; facts that do not apply are left out.
 */
export default function ArtifactLogsModal(props: ArtifactLogsModalProps) {
  const { branch, buildSeconds, buildStatus, commitHead, deploys, serverId } =
    props;
  const t = useDevetekTranslations(
    'page.applicationDetail.releases.buildProgress',
  );
  const td = useDevetekTranslations(
    'page.applicationDetail.releases.buildDetails',
  );
  const tr = useDevetekTranslations('page.applicationDetail.remoteBuilds');
  const [view, setView] = useState<BuildLogView>('steps');
  const contentRef = useRef<HTMLDivElement>(null);

  const details = useBuildDetails(props);
  const nowMs = useTickingNow(details.active);

  const builds = details.remote.status === 'ready' ? details.remote.builds : [];
  const remote = pickRemoteBuild(builds, serverId);
  const handoff = handoffFor(remote, serverId);
  const place =
    details.remote.status === 'ready'
      ? remote
        ? 'github_actions'
        : 'server'
      : null;

  const status = overallStatus({
    remote,
    handoff,
    progress: details.progress,
    artifactStatus: buildStatus,
  });
  const totalMs = totalBuildMs({
    remote,
    progress: details.progress,
    nowMs,
    buildSeconds,
  });

  const serverName =
    deploys?.find((deploy) => deploy.serverId === serverId)?.serverName ?? '';
  const serverLabel =
    serverName || (serverId ? td('build.serverName', { id: serverId }) : '');

  return (
    <DialogPrimitive.Content
      // Focus starts on the dialog itself, so no control looks pressed.
      ref={contentRef}
      onOpenAutoFocus={(event) => {
        event.preventDefault();
        contentRef.current?.focus();
      }}
      tabIndex={-1}
      className={cn(
        'fixed inset-0 z-50 flex h-[100dvh] w-full flex-col overflow-hidden bg-card shadow-2xl outline-none',
        'sm:inset-auto sm:top-1/2 sm:left-1/2 sm:h-[min(92dvh,980px)] sm:w-[calc(100vw-2rem)] sm:max-w-[1280px] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl sm:border',
        'data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-[0.98]',
      )}
    >
      <Header
        commitHead={commitHead}
        branch={branch}
        place={place}
        placeUnknown={details.remote.status === 'failed'}
        status={status}
        totalMs={totalMs}
      />

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain lg:grid lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)] lg:overflow-hidden">
        <aside className="flex flex-col gap-5 border-b p-4 sm:p-6 lg:min-h-0 lg:overflow-y-auto lg:overscroll-contain lg:border-r lg:border-b-0">
          <BuildSection
            remote={details.remote}
            build={remote}
            handoff={handoff}
            serverLabel={serverLabel}
            buildSeconds={buildSeconds}
            onRetry={details.refreshRemote}
          />
          <DeploysSection
            rows={toDeployRows({ builds, deploys })}
            loading={details.remote.status === 'loading'}
            serverId={serverId}
          />
        </aside>

        <Tabs
          value={view}
          onValueChange={(value) => setView(value as BuildLogView)}
          className="flex min-h-0 flex-col lg:overflow-hidden"
        >
          <div className="sticky top-0 z-10 flex flex-wrap items-center gap-2 border-b bg-card/95 px-4 py-2.5 backdrop-blur sm:px-6">
            <TabsList aria-label={td('tabsLabel')} className="h-9">
              <TabsTrigger value="steps" className="gap-1.5">
                <ListChecksIcon aria-hidden className="size-4" />
                {t('tabSteps')}
              </TabsTrigger>
              <TabsTrigger value="output" className="gap-1.5">
                <ScrollTextIcon aria-hidden className="size-4" />
                {t('tabOutput')}
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent
            value="steps"
            className="mt-0 p-4 sm:p-6 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:overscroll-contain"
          >
            <BuildSteps
              progress={details.progress}
              progressFailed={details.progressFailed}
              onRetry={details.refreshProgress}
              remote={remote}
              handoff={handoff}
              nowMs={nowMs}
            />
          </TabsContent>

          <TabsContent
            value="output"
            className="mt-0 flex flex-col gap-3 p-4 sm:p-6 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:overscroll-contain"
          >
            {remote && (
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-xl border bg-background/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
                {td('timeline.githubOutput')}
                {remote.runUrl && (
                  <a
                    href={remote.runUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded font-semibold text-sky-700 underline-offset-2 hover:underline focus-visible:ring-2 focus-visible:ring-sky-400/50 focus-visible:outline-none dark:text-sky-300"
                  >
                    {tr('openRun')}
                    <ExternalLinkIcon aria-hidden className="size-3.5" />
                  </a>
                )}
              </p>
            )}
            <BuildLogOutput
              {...props}
              className="h-[60vh] lg:h-[calc(min(92dvh,980px)-16rem)]"
            />
          </TabsContent>
        </Tabs>
      </div>
    </DialogPrimitive.Content>
  );
}
