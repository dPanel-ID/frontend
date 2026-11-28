import { createFileRoute } from '@tanstack/react-router';

import { noIndexHead } from '@/shared/libs/seo/head';

import { AdminPickupsDataModelProvider } from './-model/pickups-data';
import {
  AccessGuard,
  ApiAccessGuard,
  FlaggedList,
  FreeWorkers,
  Header,
  Overview,
} from './-view';

export const Route = createFileRoute(
  '/_with-app-layout/administrator/pickups/',
)({
  head: () => noIndexHead('Pickup budget'),
  component: AdminPickupsPage,
});

function AdminPickupsPage() {
  return (
    <div className="flex flex-col gap-4">
      <Header />

      <AccessGuard>
        <AdminPickupsDataModelProvider>
          <ApiAccessGuard>
            <Overview />
            <FlaggedList />
            <FreeWorkers />
          </ApiAccessGuard>
        </AdminPickupsDataModelProvider>
      </AccessGuard>
    </div>
  );
}
