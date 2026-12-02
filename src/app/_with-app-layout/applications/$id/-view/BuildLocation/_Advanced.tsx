import { useId, useState } from 'react';

import { BoxIcon, ChevronDownIcon, GitForkIcon } from 'lucide-react';

import { useDevetekTranslations } from '@/services/i18n';

import { cn } from '@/shared/libs/tailwind/cn';
import { Input } from '@/shared/presentation/atoms/Input';

import type { BuildSettingsView } from '../../-lib/build-location';
import { RUNNER_ARCHES } from '../../-rules/build-location';
import type {
  BuildDraftField,
  BuildDraftIssues,
  BuildFlavour,
  BuildLocationDraft,
  RunnerArch,
} from '../../-rules/build-location';

import { ChoiceGroup } from './_ChoiceGroup';

/**
 * Rare options, closed by default: which GitHub runners build each kind of
 * server, a GitHub environment, and which copy of the build step the
 * workflow uses.
 */
export function AdvancedOptions(props: {
  view: BuildSettingsView;
  draft: BuildLocationDraft;
  issues: BuildDraftIssues;
  disabled: boolean;
  onChange: (patch: Partial<BuildLocationDraft>) => void;
}) {
  const { disabled, draft, issues, onChange, view } = props;
  const t = useDevetekTranslations(
    'page.applicationDetail.buildLocation.advanced',
  );
  const id = useId();
  const hasIssue = Object.keys(issues).length > 0;
  const [open, setOpen] = useState(
    () =>
      Object.keys(view.runnerLabels).length > 0 ||
      view.environment !== '' ||
      view.flavour !== 'pinned',
  );
  const isOpen = open || hasIssue;

  const issueText = (field: BuildDraftField) => {
    const issue = issues[field];
    return issue ? t(`issues.${issue}`) : undefined;
  };

  const setRunner = (arch: RunnerArch, value: string) =>
    onChange({ runnerLabels: { ...draft.runnerLabels, [arch]: value } });

  return (
    <div className="rounded-xl border">
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={`${id}-advanced`}
        onClick={() => setOpen(!isOpen)}
        className="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-sm font-semibold focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-sky-400/50"
      >
        <span>
          {t('title')}
          <span className="block text-xs font-normal text-muted-foreground">
            {t('description')}
          </span>
        </span>
        <ChevronDownIcon
          aria-hidden
          className={cn(
            'size-4 shrink-0 text-muted-foreground transition-transform',
            isOpen && 'rotate-180',
          )}
        />
      </button>

      {isOpen && (
        <div id={`${id}-advanced`} className="flex flex-col gap-4 border-t p-3">
          <fieldset className="flex flex-col gap-3" disabled={disabled}>
            <legend className="text-sm font-semibold">
              {t('runners.title')}
            </legend>
            <p className="-mt-1 text-xs leading-relaxed text-muted-foreground">
              {t('runners.description')}
            </p>
            {RUNNER_ARCHES.map((arch) => {
              const inputId = `${id}-runner-${arch}`;
              const issue = issueText(`runnerLabels.${arch}`);
              const defaults = view.defaultRunnerLabels[arch] ?? [];

              return (
                <div key={arch} className="flex flex-col gap-1">
                  <label htmlFor={inputId} className="text-xs font-semibold">
                    {t(`runners.${arch}`)}
                  </label>
                  <Input
                    id={inputId}
                    inputSize="sm"
                    className="font-mono"
                    spellCheck={false}
                    autoComplete="off"
                    value={draft.runnerLabels[arch]}
                    placeholder={JSON.stringify(defaults)}
                    aria-invalid={issue ? true : undefined}
                    aria-describedby={`${inputId}-hint`}
                    onChange={(event) => setRunner(arch, event.target.value)}
                  />
                  <p
                    id={`${inputId}-hint`}
                    className={cn(
                      'text-xs leading-snug',
                      issue
                        ? 'text-red-600 dark:text-red-400'
                        : 'text-muted-foreground',
                    )}
                  >
                    {issue ??
                      t('runners.hint', {
                        defaults: JSON.stringify(defaults),
                      })}
                  </p>
                </div>
              );
            })}
          </fieldset>

          <div className="flex flex-col gap-1">
            <label
              htmlFor={`${id}-environment`}
              className="text-sm font-semibold"
            >
              {t('environment.title')}
            </label>
            <Input
              id={`${id}-environment`}
              inputSize="sm"
              autoComplete="off"
              disabled={disabled}
              value={draft.environment}
              placeholder={t('environment.placeholder')}
              aria-invalid={issues.environment ? true : undefined}
              aria-describedby={`${id}-environment-hint`}
              onChange={(event) =>
                onChange({ environment: event.target.value })
              }
            />
            <p
              id={`${id}-environment-hint`}
              className={cn(
                'text-xs leading-snug',
                issues.environment
                  ? 'text-red-600 dark:text-red-400'
                  : 'text-muted-foreground',
              )}
            >
              {issueText('environment') ?? t('environment.hint')}
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <p id={`${id}-flavour`} className="text-sm font-semibold">
              {t('flavour.title')}
            </p>
            <ChoiceGroup<BuildFlavour>
              labelledBy={`${id}-flavour`}
              value={draft.flavour}
              onChange={(flavour) => onChange({ flavour })}
              options={[
                {
                  value: 'pinned',
                  icon: BoxIcon,
                  title: t('flavour.pinned'),
                  description: t('flavour.pinnedDescription'),
                  disabled,
                },
                {
                  value: 'fork',
                  icon: GitForkIcon,
                  title: t('flavour.fork'),
                  description: t('flavour.forkDescription'),
                  disabled,
                },
              ]}
            />
            {draft.flavour === 'fork' && (
              <div className="flex flex-col gap-1">
                <label
                  htmlFor={`${id}-action-ref`}
                  className="text-xs font-semibold"
                >
                  {t('flavour.actionRef')}
                </label>
                <Input
                  id={`${id}-action-ref`}
                  inputSize="sm"
                  className="font-mono"
                  spellCheck={false}
                  autoComplete="off"
                  disabled={disabled}
                  value={draft.actionRef}
                  placeholder={t('flavour.actionRefPlaceholder')}
                  aria-invalid={issues.actionRef ? true : undefined}
                  aria-describedby={`${id}-action-ref-hint`}
                  onChange={(event) =>
                    onChange({ actionRef: event.target.value })
                  }
                />
                <p
                  id={`${id}-action-ref-hint`}
                  className={cn(
                    'text-xs leading-snug',
                    issues.actionRef
                      ? 'text-red-600 dark:text-red-400'
                      : 'text-muted-foreground',
                  )}
                >
                  {issueText('actionRef') ?? t('flavour.actionRefHint')}
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
