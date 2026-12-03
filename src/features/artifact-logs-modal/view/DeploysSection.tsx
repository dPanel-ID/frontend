import { useDevetekTranslations } from '@/services/i18n';

import { REMOTE_BUILD_HANDOFF_TONE } from '@/entities/remote-build/lib/view';

import { cn } from '@/shared/libs/tailwind/cn';
import Shimmer from '@/shared/presentation/atoms/Shimmer';
import { StatusPill } from '@/shared/presentation/molecules/StatusPill';

import { RELEASE_OUTCOME_TONE } from '../lib/describe-build';
import type { DeployRow } from '../lib/describe-build';

import { ReasonCode } from './BuildSection';

interface DeploysSectionProps {
  rows: DeployRow[];
  loading: boolean;
  /** The server being looked at; its row is marked. */
  serverId?: string;
}

/** Every deploy of the build: which server, how it went, and why. */
export default function DeploysSection(props: DeploysSectionProps) {
  const { loading, rows, serverId } = props;
  const td = useDevetekTranslations(
    'page.applicationDetail.releases.buildDetails',
  );

  return (
    <section
      aria-labelledby="build-details-deploys"
      className="flex flex-col gap-3"
    >
      <div>
        <h3 id="build-details-deploys" className="text-sm font-bold">
          {td('deploys.title')}
        </h3>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {td('deploys.description')}
        </p>
      </div>

      {loading ? (
        <div aria-hidden className="flex flex-col gap-2">
          <Shimmer className="h-14 w-full rounded-xl" />
          <Shimmer className="h-14 w-full rounded-xl" />
        </div>
      ) : rows.length === 0 ? (
        <p className="rounded-xl border border-dashed px-3 py-4 text-center text-xs text-muted-foreground">
          {td('deploys.empty')}
        </p>
      ) : (
        <ul className="flex flex-col gap-2" aria-label={td('deploys.title')}>
          {rows.map((row) => (
            <DeployItem
              key={row.key}
              row={row}
              current={!!serverId && row.serverId === serverId}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

function DeployItem(props: { row: DeployRow; current: boolean }) {
  const { current, row } = props;
  const td = useDevetekTranslations(
    'page.applicationDetail.releases.buildDetails',
  );
  const tr = useDevetekTranslations('page.applicationDetail.remoteBuilds');

  const server =
    row.serverName ||
    (row.serverId ? td('build.serverName', { id: row.serverId }) : '');
  const outcome =
    row.outcome.kind === 'handoff'
      ? {
          tone: REMOTE_BUILD_HANDOFF_TONE[row.outcome.handoff],
          label: tr(`handoff.${row.outcome.handoff}`),
          pulse: row.outcome.handoff === 'pending',
        }
      : {
          tone: RELEASE_OUTCOME_TONE[row.outcome.status],
          label: td(`deploys.outcome.${row.outcome.status}`),
          pulse:
            row.outcome.status === 'progress' ||
            row.outcome.status === 'deleting',
        };

  return (
    <li
      aria-current={current ? 'true' : undefined}
      className={cn(
        'flex flex-col gap-1.5 rounded-xl border bg-card px-3 py-2.5',
        current && 'border-sky-400/50 ring-1 ring-sky-400/30',
      )}
    >
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="text-sm font-semibold">
          {row.deploymentId
            ? tr('deploys.deployment', { id: row.deploymentId })
            : tr('deploys.deploymentUnknown')}
        </span>
        {server && (
          <span
            className="min-w-0 truncate text-xs text-muted-foreground"
            title={server}
          >
            {server}
          </span>
        )}
        <span className="ml-auto flex flex-wrap items-center justify-end gap-1.5">
          {row.reused && (
            <span className="rounded-full border px-1.5 text-[10px] font-semibold whitespace-nowrap text-muted-foreground">
              {tr('deploys.reused')}
            </span>
          )}
          <StatusPill
            tone={outcome.tone}
            label={outcome.label}
            pulse={outcome.pulse}
          />
        </span>
      </div>
      {row.message && (
        <p className="text-xs leading-relaxed break-words">{row.message}</p>
      )}
      {row.code && (
        <ReasonCode code={row.code} hint={row.hintKey ? tr(row.hintKey) : ''} />
      )}
    </li>
  );
}
