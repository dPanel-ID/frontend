import * as Workers$Id from './workers.$id';
import * as Workers$IdInstallCommand from './workers.$id.install-command';
import * as Workers$IdInstallOnServer from './workers.$id.install-on-server';
import * as Workers$IdInstallStatus from './workers.$id.install-status';
import * as Workers$IdToken from './workers.$id.token';
import * as WorkersCreate from './workers.create';
import * as WorkersFind from './workers.find';
import * as WorkersMode from './workers.mode';

const Root = {
  Find: WorkersFind,
  Create: WorkersCreate,
  Mode: WorkersMode,
  $Id: {
    Remove: Workers$Id,
    Token: Workers$IdToken,
    InstallCommand: Workers$IdInstallCommand,
    InstallOnServer: Workers$IdInstallOnServer,
    InstallStatus: Workers$IdInstallStatus,
  },
};

export default Root;
