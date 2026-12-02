import { ExternalLinkIcon, GithubIcon } from 'lucide-react';

import { useDevetekTranslations } from '@/services/i18n';

import { cn } from '@/shared/libs/tailwind/cn';
import { Button } from '@/shared/presentation/atoms/ButtonV2';

import type { BuildRefusal } from '../../-lib/build-location';

/** Where people install the dPanel GitHub app, when this build knows it. */
function githubAppInstallUrl(): string {
  const base = (import.meta.env.VITE_GITHUB_APP_URL as string | undefined)
    ?.trim()
    .replace(/\/+$/, '');
  return base ? `${base}/installations/new` : '';
}

/**
 * A refused call: the API's plain sentence, then the next step its stable
 * reason code points to (a hint, and a button or link where one helps).
 */
export function RefusalNote(props: {
  refusal: BuildRefusal;
  onConnectGithub: () => void;
  className?: string;
}) {
  const { className, onConnectGithub, refusal } = props;
  const t = useDevetekTranslations('page.applicationDetail.buildLocation');
  const installUrl =
    refusal.action === 'install_github_app' ? githubAppInstallUrl() : '';

  return (
    <div
      role="alert"
      className={cn('flex flex-col items-start gap-1.5', className)}
    >
      <p className="text-xs leading-relaxed text-red-600 dark:text-red-400">
        {refusal.message}
      </p>
      {refusal.reason && (
        <p className="text-xs leading-relaxed text-muted-foreground">
          {t(`refusal.${refusal.reason}`)}
        </p>
      )}
      {refusal.action === 'connect_github' && (
        <Button
          type="button"
          size="xs"
          buttonStyle="outline"
          buttonColor="secondary"
          onClick={onConnectGithub}
        >
          <GithubIcon aria-hidden />
          {t('save.connectGithub')}
        </Button>
      )}
      {installUrl && (
        <a
          href={installUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 rounded-md text-xs font-semibold text-sky-700 underline-offset-2 hover:underline focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-sky-400/50 dark:text-sky-300"
        >
          <ExternalLinkIcon className="size-3.5" aria-hidden />
          {t('installGithubApp')}
        </a>
      )}
    </div>
  );
}
