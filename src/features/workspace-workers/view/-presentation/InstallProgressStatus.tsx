import { useDevetekTranslations } from '@/services/i18n';

import { StatusPill } from '@/shared/presentation/molecules/StatusPill';
import type { StatusTone } from '@/shared/presentation/molecules/StatusPill';

import type {
  WorkerInstallPhase,
  WorkerInstallProgress,
} from '../../lib/worker-install';

const PHASE_TONES: Record<WorkerInstallPhase, StatusTone> = {
  waiting: 'info',
  started: 'info',
  installing: 'info',
  ready: 'success',
  failed: 'danger',
  expired: 'warning',
};

interface InstallProgressStatusProps {
  name: string;
  progress: WorkerInstallProgress;
  /** `command` for a command run by hand, `server` for an agent install. */
  mode: 'command' | 'server';
}

/** How far an install got, as a live status line. */
export default function InstallProgressStatus(
  props: InstallProgressStatusProps,
) {
  const { mode, name, progress } = props;
  const t = useDevetekTranslations('widget.workers.install');
  const { phase } = progress;
  const messages = mode === 'server' ? 'serverMessage' : 'message';

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-start gap-2 rounded-lg border bg-background/60 p-3"
    >
      <StatusPill
        tone={PHASE_TONES[phase]}
        label={t(`phase.${phase}`)}
        pulse={
          phase === 'waiting' || phase === 'started' || phase === 'installing'
        }
        className="shrink-0"
      />
      <span className="min-w-0 text-sm leading-relaxed text-muted-foreground">
        {phase === 'failed'
          ? t(`${messages}.failed`, {
              reason: progress.reasonText || progress.reason,
            })
          : t(`${messages}.${phase}`, { name })}
      </span>
    </div>
  );
}
