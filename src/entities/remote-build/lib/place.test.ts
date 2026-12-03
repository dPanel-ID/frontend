import { describe, expect, it } from 'vitest';

import { SERVER_ONLY_INDEX, buildPlaceOf, toBuildPlaceIndex } from './place';
import { toRemoteBuildList } from './view';

const builds = toRemoteBuildList({
  builds: [
    {
      id: 'rb_new',
      artifact_id: '812',
      status: 'succeeded',
      finished_at: '2026-12-02T12:00:00Z',
      deploys: [
        { deployment_id: '531', machine_id: '89', handoff: 'prebuilt' },
      ],
    },
    {
      id: 'rb_new_arm',
      artifact_id: '812',
      status: 'failed',
      finished_at: '2026-12-02T12:01:00Z',
      deploys: [{ deployment_id: '532', machine_id: '90', handoff: 'server' }],
    },
    {
      id: 'rb_old',
      artifact_id: 800,
      status: 'succeeded',
      finished_at: '2026-12-01T09:00:00Z',
      deploys: [
        { deployment_id: '500', machine_id: '89', handoff: 'prebuilt' },
      ],
    },
    // An answer from before builds named their artifact.
    { id: 'rb_legacy', status: 'succeeded' },
  ],
});

describe('buildPlaceOf', () => {
  it('names builds made on GitHub Actions and the ones that fell back', () => {
    const index = toBuildPlaceIndex(builds, 50);

    expect(buildPlaceOf(index, { id: '812' })).toEqual({
      place: 'github_actions',
      fellBack: true,
    });
    expect(buildPlaceOf(index, { id: '800' })).toEqual({
      place: 'github_actions',
      fellBack: false,
    });
    // The answer holds every build there is, so the rest ran on servers.
    expect(buildPlaceOf(index, { id: '700' })).toEqual({
      place: 'server',
      fellBack: false,
    });
  });

  it('says nothing about a build older than a full answer reaches', () => {
    const index = toBuildPlaceIndex(builds, builds.length);

    expect(
      buildPlaceOf(index, { id: '700', createdAt: '2026-11-20T00:00:00Z' }),
    ).toBeNull();
    // Newer than the oldest listed build: it would have been listed.
    expect(
      buildPlaceOf(index, { id: '813', createdAt: '2026-12-02T13:00:00Z' }),
    ).toEqual({ place: 'server', fellBack: false });
    expect(
      buildPlaceOf(index, { id: '700', createdAt: 'not a date' }),
    ).toBeNull();
  });

  it('knows nothing before the answer arrives, and all-server without the feature', () => {
    expect(buildPlaceOf(null, { id: '812' })).toBeNull();
    expect(buildPlaceOf(SERVER_ONLY_INDEX, { id: '812' })).toEqual({
      place: 'server',
      fellBack: false,
    });
  });
});
