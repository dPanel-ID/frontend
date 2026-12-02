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

/** The application's recent builds on GitHub Actions. */
export function useRemoteBuilds(applicationId: string) {
  return ApiApplication.RemoteBuilds.$Id.useGet({
    applicationId,
    limit: 5,
    options: {
      skip: !applicationId,
      // Background refreshes keep the last answer on screen.
      silentRefresh: true,
      refetchOnVisible: true,
    },
  });
}
