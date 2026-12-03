import { describe, expect, it } from 'vitest';

import { toRemoteBuildList } from '@/entities/remote-build/lib/view';

import type { BuildProgressV1 } from '@/shared/api/-dtos/application';

import {
  githubPhaseStatus,
  handoffFor,
  overallStatus,
  pickRemoteBuild,
  toDeployRows,
  totalBuildMs,
} from './describe-build';

const [amd, arm] = toRemoteBuildList({
  builds: [
    {
      id: 'rb_amd',
      artifact_id: '812',
      status: 'succeeded',
      github_build_seconds: 134,
      deploys: [
        { deployment_id: '530', machine_id: '88', handoff: 'prebuilt' },
        {
          deployment_id: '532',
          machine_id: '90',
          handoff: 'server',
          reused: true,
          message:
            'The server did not install the build made on GitHub Actions (checksum_mismatch): the file changed.',
        },
      ],
    },
    {
      id: 'rb_arm',
      artifact_id: '812',
      status: 'failed',
      error_code: 'build_failed',
      deploys: [{ deployment_id: '531', machine_id: '89', handoff: 'stopped' }],
    },
  ],
});

const progress = (
  status: BuildProgressV1['status'],
  stages: BuildProgressV1['stages'] = [],
): BuildProgressV1 => ({ status, stages });

describe('pickRemoteBuild', () => {
  it('picks the build made for the platform of the server', () => {
    expect(pickRemoteBuild([amd!, arm!], '89')?.id).toBe('rb_arm');
    expect(pickRemoteBuild([amd!, arm!], '88')?.id).toBe('rb_amd');
    // A server not listed yet sees the newest build.
    expect(pickRemoteBuild([amd!, arm!], '99')?.id).toBe('rb_amd');
    expect(pickRemoteBuild([], '88')).toBeNull();
  });

  it('finds what the build meant for the server', () => {
    expect(handoffFor(amd!, '90')?.handoff).toBe('server');
    expect(handoffFor(amd!, '99')).toBeNull();
    expect(handoffFor(null, '88')).toBeNull();
  });
});

describe('overallStatus', () => {
  it('follows GitHub while it builds, then the server', () => {
    const building = toRemoteBuildList({
      builds: [{ id: 'rb', status: 'running' }],
    })[0]!;
    expect(
      overallStatus({ remote: building, handoff: null, progress: undefined }),
    ).toBe('running');
    expect(
      overallStatus({
        remote: amd!,
        handoff: handoffFor(amd!, '88'),
        progress: progress('succeeded'),
      }),
    ).toBe('succeeded');
  });

  it('fails a deploy GitHub could not build for', () => {
    expect(
      overallStatus({
        remote: arm!,
        handoff: handoffFor(arm!, '89'),
        progress: progress('none'),
      }),
    ).toBe('failed');
  });

  it('waits for the server once GitHub is done', () => {
    const waiting = toRemoteBuildList({
      builds: [
        {
          id: 'rb',
          status: 'succeeded',
          deploys: [{ machine_id: '88', handoff: '' }],
        },
      ],
    })[0]!;
    expect(
      overallStatus({
        remote: waiting,
        handoff: handoffFor(waiting, '88'),
        progress: progress('none'),
      }),
    ).toBe('waiting');
  });

  it('falls back to the stored state of a server build', () => {
    expect(
      overallStatus({
        remote: null,
        handoff: null,
        progress: undefined,
        artifactStatus: 'ready',
      }),
    ).toBe('succeeded');
    expect(
      overallStatus({ remote: null, handoff: null, progress: undefined }),
    ).toBe('unknown');
  });
});

describe('totalBuildMs', () => {
  it('adds the time on GitHub to the time on the server', () => {
    const stages: BuildProgressV1['stages'] = [
      {
        key: 'setup',
        kind: 'setup',
        status: 'succeeded',
        started_at: '2026-12-02T11:00:00Z',
        finished_at: '2026-12-02T11:00:30Z',
        steps: [],
      },
    ];
    expect(
      totalBuildMs({
        remote: amd!,
        progress: progress('succeeded', stages),
        nowMs: 0,
      }),
    ).toBe(164_000);
    expect(
      totalBuildMs({
        remote: null,
        progress: undefined,
        nowMs: 0,
        buildSeconds: 42,
      }),
    ).toBe(42_000);
  });
});

describe('githubPhaseStatus', () => {
  it('maps the build on GitHub to a step status', () => {
    expect(githubPhaseStatus(amd!)).toBe('succeeded');
    expect(githubPhaseStatus(arm!)).toBe('failed');
  });
});

describe('toDeployRows', () => {
  const releases = [
    {
      deploymentId: '530',
      serverId: '88',
      serverName: 'web-1',
      status: 'ready',
    },
    { deploymentId: '540', serverId: '91', serverName: 'web-4', status: 'odd' },
  ];

  it('lists every deploy of a GitHub build with its reason and next step', () => {
    const rows = toDeployRows({ builds: [amd!, arm!], deploys: releases });

    expect(rows.map((row) => row.deploymentId)).toEqual(['530', '532', '531']);
    expect(rows[0]).toMatchObject({
      serverName: 'web-1',
      outcome: { kind: 'handoff', handoff: 'prebuilt' },
      code: '',
    });
    // A fallback names the server's own code.
    expect(rows[1]).toMatchObject({
      serverName: '',
      serverId: '90',
      reused: true,
      outcome: { kind: 'handoff', handoff: 'server' },
      code: 'checksum_mismatch',
      hintKey: 'installHint.checksum_mismatch',
    });
    // A stopped deploy names the build's code.
    expect(rows[2]).toMatchObject({
      code: 'build_failed',
      hintKey: 'errorHint.build_failed',
    });
  });

  it('lists the releases of a server build', () => {
    expect(toDeployRows({ builds: [], deploys: releases })).toMatchObject([
      { serverName: 'web-1', outcome: { kind: 'release', status: 'ready' } },
      { serverName: 'web-4', outcome: { kind: 'release', status: 'unknown' } },
    ]);
    expect(toDeployRows({ builds: [], deploys: undefined })).toEqual([]);
  });
});
