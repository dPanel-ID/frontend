import { createFileRoute } from '@tanstack/react-router';

import { noIndexHead } from '@/shared/libs/seo/head';

import { AdminWorkersDataModelProvider } from './-model/workers-data';
import {
  AccessGuard,
  ApiAccessGuard,
  Header,
  Overview,
  Servers,
  Toolbar,
  WorkerList,
} from './-view';

export const Route = createFileRoute(
  '/_with-app-layout/administrator/workers/',
)({
  head: () => noIndexHead('Shared workers'),
  component: AdminWorkersPage,
});

function AdminWorkersPage() {
  return (
    <div className="flex flex-col gap-4">
      <Header />

      <AccessGuard>
        <AdminWorkersDataModelProvider>
          <ApiAccessGuard>
            <Toolbar />
            <Overview />
            <WorkerList />
            <Servers />
          </ApiAccessGuard>
        </AdminWorkersDataModelProvider>
      </AccessGuard>
    </div>
  );
}
