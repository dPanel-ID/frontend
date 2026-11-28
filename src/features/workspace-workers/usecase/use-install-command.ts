import useHandler from '@/shared/libs/react-hooks/useHandler';

import type { WorkerRow } from '../rules/types';
import { useWorkerInstallModal } from '../view/WorkerInstallModal';

interface Params {
  workspaceId: string;
  onSuccess: () => void;
}

/** Opens a new install command for a VM worker, followed until it connects. */
export default function useInstallCommandUsecase(params: Params) {
  const { onSuccess, workspaceId } = params;
  const [openModal] = useWorkerInstallModal();

  const handleUsecase = useHandler((worker: WorkerRow) => {
    openModal({ workspaceId, worker, onConnected: onSuccess });
  });

  return [handleUsecase] as const;
}
