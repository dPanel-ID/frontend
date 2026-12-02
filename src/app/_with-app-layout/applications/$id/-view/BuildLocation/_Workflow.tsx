import {
  ExternalLinkIcon,
  FileCodeIcon,
  GitPullRequestIcon,
  ListChecksIcon,
} from 'lucide-react';

import { useDevetekTranslations } from '@/services/i18n';

import { Button } from '@/shared/presentation/atoms/ButtonV2';
import { Spinner } from '@/shared/presentation/atoms/Spinner';
import { StatusPill } from '@/shared/presentation/molecules/StatusPill';
import { flowCtaClassName } from '@/shared/presentation/organisms/FlowHero';

import {
  WORKFLOW_STATE_TONE,
  workflowNextStep,
} from '../../-lib/build-location';
import type { BuildSettingsView } from '../../-lib/build-location';
import type { BuildWorkflowState } from '../../-usecase/build-workflow';

import { RefusalNote } from './_RefusalNote';
import { WorkflowFile } from './_WorkflowFile';

/**
 * The workflow file GitHub runs, its state in the repository, and the one
 * next step to get it there.
 */
export function WorkflowStatus(props: {
  view: BuildSettingsView;
  /** False until the switch to GitHub Actions is saved. */
  saved: boolean;
  state: BuildWorkflowState;
  onOpenPullRequest: () => void;
  onShowFile: () => void;
  onHideFile: () => void;
  onConnectGithub: () => void;
}) {
  const {
    onConnectGithub,
    onHideFile,
    onOpenPullRequest,
    onShowFile,
    saved,
    state,
    view,
  } = props;
  const t = useDevetekTranslations(
    'page.applicationDetail.buildLocation.workflow',
  );
  const { workflow } = view;
  const next = workflowNextStep(workflow);
  const result = state.result;
  const pullRequestUrl =
    result?.delivery === 'pull_request'
      ? result.pullRequestUrl
      : workflow.pullRequestUrl;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-2 rounded-xl border p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3
            id="build-workflow-title"
            className="flex items-center gap-2 text-sm font-semibold"
          >
            <FileCodeIcon
              className="size-4 text-muted-foreground"
              aria-hidden
            />
            {t('title')}
          </h3>
          {saved && (
            <StatusPill
              tone={WORKFLOW_STATE_TONE[workflow.state]}
              label={t(`state.${workflow.state}`)}
              pulse={workflow.state === 'pending_pr'}
            />
          )}
        </div>

        <p className="text-xs leading-relaxed text-muted-foreground">
          {t('description')}{' '}
          <code className="rounded bg-muted px-1 py-0.5 font-mono text-[11px] text-primary break-all">
            {workflow.path}
          </code>
        </p>

        <p className="text-sm leading-relaxed" role="status" aria-live="polite">
          {!saved
            ? t('notSaved')
            : workflow.message || t(`stateHint.${workflow.state}`)}
        </p>

        {state.error && (
          <RefusalNote
            refusal={state.error}
            onConnectGithub={onConnectGithub}
            className="rounded-lg border border-red-400/30 bg-red-500/10 p-2.5"
          />
        )}

        {result?.delivery === 'present' && (
          <p className="text-xs text-emerald-700 dark:text-emerald-300">
            {t('alreadyPresent')}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-2">
          {saved &&
            next === 'open_pull_request' &&
            view.canChange &&
            !result && (
              <button
                type="button"
                className={flowCtaClassName('sky', 'px-3 py-1.5')}
                disabled={state.pending != null}
                onClick={onOpenPullRequest}
              >
                {state.pending === 'pull_request' ? (
                  <Spinner />
                ) : (
                  <GitPullRequestIcon className="size-4" aria-hidden />
                )}
                {workflow.state === 'outdated'
                  ? t('updateByPullRequest')
                  : t('addByPullRequest')}
              </button>
            )}

          {pullRequestUrl &&
            (next === 'review_pull_request' ||
              result?.delivery === 'pull_request') && (
              <a
                href={pullRequestUrl}
                target="_blank"
                rel="noreferrer"
                className={flowCtaClassName('sky', 'px-3 py-1.5')}
              >
                <ExternalLinkIcon className="size-4" aria-hidden />
                {t('openPullRequest')}
              </a>
            )}

          {!state.file && (
            <Button
              size="sm"
              buttonStyle="outline"
              buttonColor="secondary"
              disabled={state.pending != null}
              onClick={onShowFile}
            >
              {state.pending === 'file' ? (
                <Spinner />
              ) : (
                <FileCodeIcon aria-hidden />
              )}
              {saved &&
              (workflow.state === 'ready' ||
                workflow.state === 'customised' ||
                workflow.state === 'pending_pr')
                ? t('viewFile')
                : t('showFile')}
            </Button>
          )}
        </div>

        {saved && next === 'open_pull_request' && !view.canChange && (
          <p className="text-xs text-muted-foreground">{t('askAdmin')}</p>
        )}
      </div>

      {state.file && (
        <WorkflowFile
          file={state.file}
          branch={view.defaultBranch}
          reason={result?.delivery === 'manual' ? result.reason : undefined}
          onClose={onHideFile}
        />
      )}
    </div>
  );
}

/**
 * What a GitHub organization must allow for the build to run there. Strict
 * organizations block some of these by default, so the list is shown in full.
 */
export function BuildRequirements(props: { requirements: string[] }) {
  const { requirements } = props;
  const t = useDevetekTranslations(
    'page.applicationDetail.buildLocation.requirements',
  );
  if (requirements.length === 0) return null;

  return (
    <section
      aria-labelledby="build-requirements-title"
      className="flex flex-col gap-2 rounded-xl border p-3"
    >
      <h3
        id="build-requirements-title"
        className="flex items-center gap-2 text-sm font-semibold"
      >
        <ListChecksIcon className="size-4 text-muted-foreground" aria-hidden />
        {t('title')}
      </h3>
      <p className="text-xs leading-relaxed text-muted-foreground">
        {t('description')}
      </p>
      <ul className="flex flex-col gap-1.5">
        {requirements.map((requirement) => (
          <li
            key={requirement}
            className="flex items-start gap-2 text-sm leading-snug"
          >
            <span
              aria-hidden
              className="mt-1.5 size-1.5 shrink-0 rounded-full bg-sky-500"
            />
            <span className="min-w-0 break-words">{requirement}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
