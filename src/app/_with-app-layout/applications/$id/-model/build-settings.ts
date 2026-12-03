import { ApiApplication } from '@/shared/api';
import { useAdapter } from '@/shared/libs/api-client';

import { toBuildSettingsView } from '../-lib/build-location';

/** Where the application builds, as the card shows it. */
export function useBuildSettings(applicationId: string) {
  const [response, refresh] = ApiApplication.BuildSettings.$Id.useGet({
    applicationId,
    options: { skip: !applicationId },
  });
  const settings = useAdapter(response, (raw) => toBuildSettingsView(raw));

  return { settings, refresh };
}
