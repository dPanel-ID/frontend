import { useState } from 'react';

import {
  CircleSlashIcon,
  EyeIcon,
  GithubIcon,
  InfoIcon,
  ServerIcon,
  ShieldCheckIcon,
} from 'lucide-react';

import { useDevetekLocale, useDevetekTranslations } from '@/services/i18n';

import type { DTOs } from '@/shared/api';
import { Button } from '@/shared/presentation/atoms/ButtonV2';
import { Spinner } from '@/shared/presentation/atoms/Spinner';
import { flowCtaClassName } from '@/shared/presentation/organisms/FlowHero';

import {
  toBuildDraft,
  toBuildSettingsPayload,
  validateBuildDraft,
} from '../../-lib/build-location';
import type { BuildSettingsView } from '../../-lib/build-location';
import type {
  BuildFallback,
  BuildLocationDraft,
  BuildOn,
} from '../../-rules/build-location';
import type { BuildSettingsSaveState } from '../../-usecase/build-settings-save';
import type { BuildWorkflowState } from '../../-usecase/build-workflow';

import { AdvancedOptions } from './_Advanced';
import { ChoiceGroup } from './_ChoiceGroup';
import { BuildRequirements, WorkflowStatus } from './_Workflow';

export interface BuildLocationFormProps {
  view: BuildSettingsView;
  saveState: BuildSettingsSaveState;
  workflowState: BuildWorkflowState;
  onSave: (payload: DTOs.BuildSettingsPayloadV1, buildOn: BuildOn) => void;
  /** Called on every edit, so an old "saved" or error note goes away. */
  onEdit: () => void;
  onOpenPullRequest: () => void;
  onShowFile: () => void;
  onHideFile: () => void;
  /** Starts the app's GitHub connect flow. */
  onConnectGithub: () => void;
}

/**
 * The choice between building on the server and building on GitHub Actions,
 * with what GitHub Actions needs once chosen. Starts from the saved setting;
 * the parent remounts it when the saved setting changes.
 */
export function BuildLocationForm(props: BuildLocationFormProps) {
  const {
    onConnectGithub,
    onEdit,
    onHideFile,
    onOpenPullRequest,
    onSave,
    onShowFile,
    saveState,
    view,
    workflowState,
  } = props;
  const t = useDevetekTranslations('page.applicationDetail.buildLocation');
  const locale = useDevetekLocale();
  const [draft, setDraft] = useState<BuildLocationDraft>(() =>
    toBuildDraft(view),
  );

  const readOnly = !view.canChange;
  const saving = saveState.status === 'saving';
  const issues = validateBuildDraft(draft);
  const valid = Object.keys(issues).length === 0;
  const payload = valid ? toBuildSettingsPayload(view, draft) : null;
  const dirty = JSON.stringify(draft) !== JSON.stringify(toBuildDraft(view));
  const onGithub = draft.buildOn === 'github_actions';
  // A setting already on GitHub Actions stays choosable after access ends,
  // so it can be read; switching to it needs access.
  const githubBlocked = !view.available && view.buildOn !== 'github_actions';

  const confirmedDate = view.adminConfirmedAt
    ? new Date(view.adminConfirmedAt)
    : null;
  const confirmedAt =
    confirmedDate && !Number.isNaN(confirmedDate.getTime())
      ? confirmedDate
      : null;

  const update = (patch: Partial<BuildLocationDraft>) => {
    setDraft((current) => ({ ...current, ...patch }));
    onEdit();
  };

  const submit = () => {
    if (!payload || saving) return;
    onSave(payload, draft.buildOn);
  };

  return (
    <div className="flex flex-col gap-4">
      <form
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        {readOnly && (
          <p className="flex items-start gap-2 rounded-lg border bg-background/60 p-3 text-xs leading-relaxed text-muted-foreground">
            <EyeIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
            {t('readOnly')}
          </p>
        )}

        <div className="flex flex-col gap-2">
          <p id="build-location-choice" className="sr-only">
            {t('title')}
          </p>
          <ChoiceGroup<BuildOn>
            labelledBy="build-location-choice"
            value={draft.buildOn}
            onChange={(buildOn) => update({ buildOn })}
            options={[
              {
                value: 'server',
                icon: ServerIcon,
                title: t('options.server.title'),
                description: t('options.server.description'),
                disabled: readOnly,
              },
              {
                value: 'github_actions',
                icon: GithubIcon,
                title: t('options.githubActions.title'),
                description: t('options.githubActions.description'),
                disabled: readOnly || githubBlocked,
                note:
                  !view.available && view.unavailableReason ? (
                    <p className="flex items-start gap-1.5 px-1 text-xs leading-snug text-muted-foreground">
                      <InfoIcon
                        className="mt-0.5 size-3.5 shrink-0"
                        aria-hidden
                      />
                      {view.unavailableReason}
                    </p>
                  ) : undefined,
              },
            ]}
          />
        </div>

        {view.buildOn === 'github_actions' && view.adminConfirmedBy && (
          <p className="flex items-start gap-1.5 text-xs leading-relaxed text-muted-foreground">
            <ShieldCheckIcon
              className="mt-0.5 size-3.5 shrink-0 text-emerald-600 dark:text-emerald-400"
              aria-hidden
            />
            {confirmedAt
              ? t('adminConfirmed', {
                  login: view.adminConfirmedBy,
                  date: confirmedAt.toLocaleDateString(locale, {
                    dateStyle: 'medium',
                  }),
                })
              : t('adminConfirmedNoDate', { login: view.adminConfirmedBy })}
          </p>
        )}

        {onGithub && view.canChange && (
          <p className="text-xs leading-relaxed text-muted-foreground">
            {t('adminProof')}
          </p>
        )}

        {onGithub && (
          <div className="flex flex-col gap-2">
            <p id="build-location-fallback" className="text-sm font-semibold">
              {t('fallback.title')}
            </p>
            <p className="-mt-1 text-xs leading-relaxed text-muted-foreground">
              {t('fallback.description')}
            </p>
            <ChoiceGroup<BuildFallback>
              labelledBy="build-location-fallback"
              value={draft.fallback}
              onChange={(fallback) => update({ fallback })}
              options={[
                {
                  value: 'server',
                  icon: ServerIcon,
                  title: t('fallback.server.title'),
                  description: t('fallback.server.description'),
                  disabled: readOnly,
                },
                {
                  value: 'none',
                  icon: CircleSlashIcon,
                  title: t('fallback.none.title'),
                  description: t('fallback.none.description'),
                  disabled: readOnly,
                },
              ]}
            />
          </div>
        )}

        {onGithub && (
          <AdvancedOptions
            view={view}
            draft={draft}
            issues={issues}
            disabled={readOnly}
            onChange={update}
          />
        )}

        {view.canChange && (
          <div className="flex flex-col gap-2 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-h-5 text-xs leading-relaxed">
              {saveState.status === 'failed' ? (
                <div role="alert" className="flex flex-col items-start gap-1.5">
                  <p className="text-red-600 dark:text-red-400">
                    {saveState.message}
                  </p>
                  {saveState.connectGithub && (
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
                </div>
              ) : (
                <p
                  role="status"
                  aria-live="polite"
                  className="text-muted-foreground"
                >
                  {saveState.status === 'saving'
                    ? t('save.saving')
                    : saveState.status === 'saved' && !dirty
                      ? t(`save.saved.${saveState.buildOn}`)
                      : dirty
                        ? valid
                          ? t('save.unsaved')
                          : t('save.invalid')
                        : ''}
                </p>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {dirty && (
                <Button
                  type="button"
                  size="sm"
                  buttonStyle="ghost"
                  buttonColor="secondary"
                  disabled={saving}
                  onClick={() => {
                    setDraft(toBuildDraft(view));
                    onEdit();
                  }}
                >
                  {t('save.discard')}
                </Button>
              )}
              <button
                type="submit"
                className={flowCtaClassName('sky', 'px-3 py-1.5')}
                disabled={!dirty || !payload || saving}
              >
                {saving && <Spinner />}
                {t('save.action')}
              </button>
            </div>
          </div>
        )}
      </form>

      {onGithub && (
        <>
          <WorkflowStatus
            view={view}
            saved={view.buildOn === 'github_actions'}
            state={workflowState}
            onOpenPullRequest={onOpenPullRequest}
            onShowFile={onShowFile}
            onHideFile={onHideFile}
          />
          <BuildRequirements requirements={view.requirements} />
        </>
      )}
    </div>
  );
}
