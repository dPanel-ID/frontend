import type { BuildPlace, RemoteBuildView } from '../rules';

/** Where one build ran, as the builds list shows it. */
export interface ArtifactBuildPlace {
  place: BuildPlace;
  /** A build made on GitHub Actions that at least one deploy did not use. */
  fellBack: boolean;
}

/** The application's recent builds on GitHub Actions, by artifact. */
export interface BuildPlaceIndex {
  /** True when the answer holds every build on GitHub Actions there is. */
  complete: boolean;
  /** Time of the oldest build in the answer, in ms; null when empty. */
  oldestMs: number | null;
  byArtifact: Map<string, { fellBack: boolean }>;
}

/** An index for a dPanel that has no builds on GitHub Actions at all. */
export const SERVER_ONLY_INDEX: BuildPlaceIndex = {
  complete: true,
  oldestMs: null,
  byArtifact: new Map(),
};

/**
 * Indexes the remote builds answer. `limit` is the page size that was asked
 * for: an answer shorter than it holds every build there is.
 */
export function toBuildPlaceIndex(
  builds: RemoteBuildView[],
  limit: number,
): BuildPlaceIndex {
  const byArtifact = new Map<string, { fellBack: boolean }>();
  let oldestMs: number | null = null;

  for (const build of builds) {
    const at = Date.parse(build.at);
    if (!Number.isNaN(at))
      oldestMs = oldestMs == null ? at : Math.min(oldestMs, at);
    if (!build.artifactId) continue;

    const fellBack = build.deploys.some(
      (deploy) => deploy.handoff === 'server',
    );
    const known = byArtifact.get(build.artifactId);
    byArtifact.set(build.artifactId, {
      fellBack: (known?.fellBack ?? false) || fellBack,
    });
  }

  return { complete: builds.length < limit, oldestMs, byArtifact };
}

/**
 * Where a build ran, or null when the answer cannot tell: the index is not
 * loaded, or the build is older than the builds the answer reaches.
 */
export function buildPlaceOf(
  index: BuildPlaceIndex | null,
  artifact: { id: string; createdAt?: string | Date },
): ArtifactBuildPlace | null {
  if (!index) return null;

  const remote = index.byArtifact.get(artifact.id);
  if (remote) return { place: 'github_actions', fellBack: remote.fellBack };
  if (index.complete) return { place: 'server', fellBack: false };

  // A build newer than the oldest one listed would have been listed.
  const created =
    artifact.createdAt instanceof Date
      ? artifact.createdAt.getTime()
      : artifact.createdAt
        ? Date.parse(artifact.createdAt)
        : NaN;
  if (
    index.oldestMs != null &&
    !Number.isNaN(created) &&
    created > index.oldestMs
  ) {
    return { place: 'server', fellBack: false };
  }
  return null;
}
