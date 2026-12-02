import { useState } from 'react';

import { useDevetekTranslations } from '@/services/i18n';
import { useToaster } from '@/services/toaster';

import { ApiApplication } from '@/shared/api';
import type { DTOs } from '@/shared/api';
import {
  getApiErrorDetail,
  getApiErrorStatus,
} from '@/shared/libs/api-client/lib/error';
import useHandler from '@/shared/libs/react-hooks/useHandler';

import { asksToConnectGithub } from '../-lib/build-location';
import type { BuildOn } from '../-rules/build-location';

export type BuildSettingsSaveState =
  | { status: 'idle' }
  | { status: 'saving' }
  | { status: 'saved'; buildOn: BuildOn }
  | { status: 'failed'; message: string; connectGithub: boolean };

interface Params {
  applicationId: string;
  /** Re-reads the setting after a save, so the form shows what is stored. */
  onSaved: () => void;
}

/**
 * Saves a change to where the application builds. The API's refusal is a
 * plain sentence written by dPanel (for example "Install the dPanel GitHub
 * app on acme first." or "Only an admin of the GitHub repository acme/shop
 * can …"), so it is shown as is. Turning GitHub Actions on, or changing its
 * runners, environment or action, needs proof that the person administers
 * the repository on GitHub; a refusal that asks them to connect GitHub is
 * flagged so the form can offer the connect flow.
 */
export default function useBuildSettingsSave(params: Params) {
  const { applicationId, onSaved } = params;
  const t = useDevetekTranslations('page.applicationDetail.buildLocation');
  const [openToaster] = useToaster();
  const [state, setState] = useState<BuildSettingsSaveState>({
    status: 'idle',
  });

  const save = useHandler(
    async (payload: DTOs.BuildSettingsPayloadV1, buildOn: BuildOn) => {
      setState({ status: 'saving' });
      const response = await ApiApplication.BuildSettings.$Id.doPut({
        applicationId,
        payload,
      });

      if (response.$status === 'failed') {
        const code = getApiErrorStatus(response.error);
        const detail =
          code === 400 || code === 403 || code === 422 || code === 503
            ? getApiErrorDetail(response.error).trim()
            : '';
        const message =
          detail || (code === 403 ? t('save.forbidden') : t('save.failed'));
        setState({
          status: 'failed',
          message,
          connectGithub: code === 403 && asksToConnectGithub(message),
        });
        openToaster({
          variant: 'error',
          title: t('save.failedTitle'),
          message,
        });
        return;
      }

      setState({ status: 'saved', buildOn });
      openToaster({ variant: 'success', message: t(`save.saved.${buildOn}`) });
      onSaved();
    },
  );

  /** Clears a saved or failed note once the person edits again. */
  const reset = useHandler(() => {
    setState((current) =>
      current.status === 'saving' || current.status === 'idle'
        ? current
        : { status: 'idle' },
    );
  });

  return { save, reset, state };
}
