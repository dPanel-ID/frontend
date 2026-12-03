import type { SchemaCommon } from '@/entities/shared/rules/schema';

/** One release of the build on a server, as the builds list knows it. */
export interface ArtifactLogsDeploy {
  deploymentId: SchemaCommon.UnitId;
  serverId: SchemaCommon.UnitId;
  serverName: string;
  /** The release's own state: `pending`, `progress`, `ready`, `failed`, … */
  status: string;
}

export interface ArtifactLogsModalProps {
  applicationId: SchemaCommon.UnitId;
  artifactId: SchemaCommon.UnitId;
  /** The server whose steps and output are shown. */
  serverId?: SchemaCommon.UnitId;
  commitHead: string;
  branch?: string;
  /** The build's own state: `ready`, `progress`, `failed`, `cancelled`, … */
  buildStatus?: string;
  /** How long the build took, as the builds list measured it. */
  buildSeconds?: number;
  /** Every release of this build, for server names and outcomes. */
  deploys?: ArtifactLogsDeploy[];
}
