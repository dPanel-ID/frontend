import type { CicdArtifact } from '@/entities/cicd-artifact/rules/schema';
import type { CicdDeployment } from '@/entities/cicd-deployment/rules/schema';
import type { BuildPlaceIndex } from '@/entities/remote-build/lib/place';

export interface ArtifactsHistoryListProps {
  list: CicdArtifact[];
  deploymentList: CicdDeployment[];
  /** The release currently on the server this page is looking at. */
  lastDeployment?: CicdDeployment | null;
  /** Where recent builds ran; null while that is not known. */
  buildPlaces: BuildPlaceIndex | null;
}

export interface ArtifactsHistoryStateFailedProps {
  error: Error;
  onClickRetry: () => void;
}
