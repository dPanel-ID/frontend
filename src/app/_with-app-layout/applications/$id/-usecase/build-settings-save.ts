import { useState } from 'react';

import { useDevetekTranslations } from '@/services/i18n';
import { useToaster } from '@/services/toaster';

import { ApiApplication } from '@/shared/api';
import type { DTOs } from '@/shared/api';
import useHandler from '@/shared/libs/react-hooks/useHandler';

import { toBuildRefusal } from '../-lib/build-location';
import type { BuildRefusal } from '../-lib/build-location';
import type { BuildOn } from '../-rules/build-location';

export type BuildSettingsSaveState =
  | { status: 'idle' }
  | { status: 'saving' }
  | { status: 'saved'; buildOn: BuildOn }
  | ({ status: 'failed' } & BuildRefusal);

interface Params {
  applicationId: string;
  /** Re-reads the setting after a save, so the form shows what is stored. */
  onSaved: () => void;
}

/**
 * Saves a change to where the application builds. A refusal keeps the
 * API's plain sentence as the message (dPanel writes it for people, for
 * example "Install the dPanel GitHub app on acme first.") and its stable
 * `reason` code, which picks the next step the form offers, such as
 * connecting GitHub. Turning GitHub Actions on, or changing its runners,
 * environment or action, needs proof that the person administers the
 * repository on GitHub.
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
        const refusal = toBuildRefusal(response.error, t('save.failed'));
        setState({ status: 'failed', ...refusal });
        openToaster({
          variant: 'error',
          title: t('save.failedTitle'),
          message: refusal.message,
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
