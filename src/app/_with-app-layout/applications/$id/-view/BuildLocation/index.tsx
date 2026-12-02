import { HammerIcon, RefreshCwIcon } from 'lucide-react';

import { useDevetekTranslations } from '@/services/i18n';

import { getApiErrorDetail } from '@/shared/libs/api-client/lib/error';
import { Button } from '@/shared/presentation/atoms/ButtonV2';
import Shimmer from '@/shared/presentation/atoms/Shimmer';
import SpinnerOverlay from '@/shared/presentation/atoms/SpinnerOverlay';
import { FailedState } from '@/widgets/failed-state';

import { isBuildSettingsHidden, toBuildDraft } from '../../-lib/build-location';
import { useBuildSettings } from '../../-model/build-settings';
import { useEmit } from '../../-model/events';
import useBuildSettingsSave from '../../-usecase/build-settings-save';
import useBuildWorkflow from '../../-usecase/build-workflow';
import { Section } from '../tabs/OverviewTab/_Partials';

import { BuildLocationForm } from './_Form';

function BuildLocationLoading() {
  return (
    <div className="flex flex-col gap-3" aria-hidden>
      <div className="grid gap-2 sm:grid-cols-2">
        <Shimmer className="h-20 rounded-xl" />
        <Shimmer className="h-20 rounded-xl" />
      </div>
      <Shimmer className="ml-auto h-8 w-40 rounded-lg" />
    </div>
  );
}

/**
 * "Where the build runs": on the server the application deploys to, or in
 * GitHub Actions in the application's own repository. Hidden where this
 * dPanel has no such setting or the viewer may not read it.
 */
export default function BuildLocation(props: { applicationId: string }) {
  const { applicationId } = props;
  const t = useDevetekTranslations('page.applicationDetail.buildLocation');
  const emit = useEmit();
  const { refresh, settings } = useBuildSettings(applicationId);

  const view =
    settings.$status === 'success'
      ? settings
      : settings.$status === 'loading'
        ? settings.prevData
        : undefined;

  const saver = useBuildSettingsSave({
    applicationId,
    onSaved: () => refresh(),
  });
  const workflow = useBuildWorkflow({
    applicationId,
    workflowPath: view?.workflow.path ?? '',
    onChanged: () => refresh({ abortInFlight: false }),
  });

  if (settings.$status === 'failed' && isBuildSettingsHidden(settings)) {
    return null;
  }

  const isRefetching = settings.$status === 'loading' && Boolean(view);

  return (
    <Section
      icon={HammerIcon}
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
      {settings.$status === 'failed' && !view ? (
        <div className="relative">
          <div className="opacity-50">
            <BuildLocationLoading />
          </div>
          <div className="absolute top-1/2 left-1/2 -translate-1/2 rounded-xl border bg-card p-4 pb-2 shadow-2xl">
            <FailedState.WallCentered.Retryable
              errorPayload={getApiErrorDetail(settings.error)}
              onClickRetry={() => refresh()}
            />
          </div>
        </div>
      ) : !view ? (
        <BuildLocationLoading />
      ) : (
        <SpinnerOverlay loading={isRefetching}>
          <BuildLocationForm
            // A new saved setting starts a new draft.
            key={JSON.stringify(toBuildDraft(view))}
            view={view}
            saveState={saver.state}
            workflowState={workflow.state}
            onSave={saver.save}
            onEdit={saver.reset}
            onOpenPullRequest={workflow.openPullRequest}
            onShowFile={workflow.showFile}
            onHideFile={workflow.hideFile}
            onConnectGithub={() =>
              emit('@applications::detail/github-login', null)
            }
          />
        </SpinnerOverlay>
      )}
    </Section>
  );
}
