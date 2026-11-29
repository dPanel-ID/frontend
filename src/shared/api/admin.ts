import * as PickupFind from './admin.pickup.find';
import * as ResourceFind from './admin.resource.find';
import * as ServerFind from './admin.server.find';
import * as ServerRemoved from './admin.server.removed';
import * as Task$IdDelete from './admin.task.$id.delete';
import * as Task$IdReclaim from './admin.task.$id.reclaim';
import * as TaskFind from './admin.task.find';
import * as WorkerShared$IdRemove from './admin.worker.shared.$id.remove';
import * as WorkerShared$IdRemoveStatus from './admin.worker.shared.$id.remove-status';
import * as WorkerShared$IdRestart from './admin.worker.shared.$id.restart';
import * as WorkerSharedFind from './admin.worker.shared.find';
import * as WorkerSharedInstallCommand from './admin.worker.shared.install-command';
import * as WorkerSharedInstallOnServer from './admin.worker.shared.install-on-server';
import * as WorkerSharedInstallStatus from './admin.worker.shared.install-status';

const Root = {
  Pickup: {
    Find: PickupFind,
  },
  Resource: {
    Find: ResourceFind,
  },
  Server: {
    Find: ServerFind,
    Removed: ServerRemoved,
  },
  Task: {
    Find: TaskFind,
    $Id: {
      Delete: Task$IdDelete,
      Reclaim: Task$IdReclaim,
    },
  },
  SharedWorker: {
    Find: WorkerSharedFind,
    $Id: {
      Restart: WorkerShared$IdRestart,
      Remove: WorkerShared$IdRemove,
      RemoveStatus: WorkerShared$IdRemoveStatus,
    },
    InstallCommand: WorkerSharedInstallCommand,
    InstallOnServer: WorkerSharedInstallOnServer,
    InstallStatus: WorkerSharedInstallStatus,
  },
};

export default Root;
