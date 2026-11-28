import { lazy } from 'react';

import { registerModal } from '@/services/modal';

const WorkerInstallModal = lazy(() => import('./WorkerInstallModal'));

export const useWorkerInstallModal = registerModal(WorkerInstallModal);
