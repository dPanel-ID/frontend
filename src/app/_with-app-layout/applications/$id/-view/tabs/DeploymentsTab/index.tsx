import Releases from '../../Releases';

/** Builds and the servers they were released to. */
export default function DeploymentsTab() {
  return (
    <div className="flex flex-col gap-4">
      <Releases />
    </div>
  );
}
