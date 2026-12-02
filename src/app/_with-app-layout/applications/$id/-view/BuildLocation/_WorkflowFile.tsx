import { useEffect, useState } from 'react';

import { CheckIcon, CopyIcon, FileCodeIcon, XIcon } from 'lucide-react';

import { useDevetekTranslations } from '@/services/i18n';
import { useToaster } from '@/services/toaster';

import { Button } from '@/shared/presentation/atoms/ButtonV2';

import type { WorkflowFileView } from '../../-lib/build-location';

/**
 * The workflow file to add to the repository by hand, with where it goes and
 * a copy button. The file holds no secret: the build proves itself to
 * dPanel with GitHub's own token.
 */
export function WorkflowFile(props: {
  file: WorkflowFileView;
  branch: string;
  /** Why dPanel could not add it itself, when it tried. */
  reason?: string;
  onClose: () => void;
}) {
  const { branch, file, onClose, reason } = props;
  const t = useDevetekTranslations(
    'page.applicationDetail.buildLocation.workflow.file',
  );
  const [openToaster] = useToaster();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return undefined;
    const timer = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(file.content);
      setCopied(true);
    } catch {
      openToaster({ variant: 'error', message: t('copyFailed') });
    }
  };

  return (
    <section
      aria-labelledby="build-workflow-file-title"
      className="flex flex-col gap-3 rounded-xl border bg-background/60 p-3"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h4 id="build-workflow-file-title" className="text-sm font-semibold">
            {t('title')}
          </h4>
          {reason && (
            <p className="mt-1 text-xs leading-relaxed text-amber-700 dark:text-amber-300">
              {reason}
            </p>
          )}
        </div>
        <Button
          size="icon-xs"
          buttonStyle="ghost"
          buttonColor="secondary"
          aria-label={t('close')}
          title={t('close')}
          onClick={onClose}
        >
          <XIcon />
        </Button>
      </div>

      <ol className="flex list-decimal flex-col gap-1 pl-5 text-xs leading-relaxed text-muted-foreground">
        <li>{t('step1')}</li>
        <li>
          {t('step2')}{' '}
          <code className="rounded bg-muted px-1 py-0.5 font-mono text-[11px] text-primary break-all">
            {file.path}
          </code>
        </li>
        <li>{branch ? t('step3Branch', { branch }) : t('step3')}</li>
      </ol>

      <div className="overflow-hidden rounded-xl border bg-neutral-950 text-neutral-100">
        <div className="flex items-center justify-between gap-3 border-b border-white/10 px-3 py-2">
          <span className="inline-flex min-w-0 items-center gap-2 text-xs text-neutral-400">
            <FileCodeIcon className="size-3.5 shrink-0" aria-hidden />
            <span className="truncate">{file.path}</span>
          </span>
          <Button
            size="sm"
            buttonStyle="ghost"
            buttonColor="secondary"
            className="h-7 shrink-0 text-neutral-200 hover:bg-white/10 hover:text-white"
            onClick={handleCopy}
          >
            {copied ? (
              <CheckIcon className="size-3.5" aria-hidden />
            ) : (
              <CopyIcon className="size-3.5" aria-hidden />
            )}
            {copied ? t('copied') : t('copy')}
          </Button>
        </div>
        <pre
          tabIndex={0}
          aria-label={t('contentLabel')}
          className="max-h-80 overflow-auto p-3 font-mono text-xs leading-relaxed focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-sky-400/50"
        >
          {file.content}
        </pre>
      </div>
    </section>
  );
}
