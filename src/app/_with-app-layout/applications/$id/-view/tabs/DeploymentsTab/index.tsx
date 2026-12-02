import { useAppDataModel } from '../../../-model/app-data';
import Releases from '../../Releases';
import RemoteBuilds from '../../RemoteBuilds';

/** Builds and the servers they were released to. */
export default function DeploymentsTab() {
  const [applicationId] = useAppDataModel((s) => [s.applicationId]);

  return (
    <div className="flex flex-col gap-4">
      <RemoteBuilds applicationId={String(applicationId)} />
      <Releases />
    </div>
  );
}
