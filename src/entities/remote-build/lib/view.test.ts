import { describe, expect, it } from 'vitest';

import type { DTOs } from '@/shared/api';

import { installErrorCodeOf, splitDuration, toRemoteBuildList } from './view';

describe('toRemoteBuildList', () => {
  it('maps builds and drops broken entries', () => {
    const builds = toRemoteBuildList({
      builds: [
        {
          id: 'rb_one',
          status: 'failed',
          handoff: 'stopped',
          error_code: 'build_failed',
          commit: 'db951b0d96b1f8ad5dfa18901f4e63f81ce52c44',
          ref: 'refs/heads/main',
          runner_labels: ['ubuntu-24.04'],
          run_url: 'https://github.com/acme/shop/actions/runs/1',
          failed_step: 'Build',
          log_tail: 'error: exit 2\n',
          size_bytes: null,
          created_at: '2026-12-02T11:00:00Z',
          finished_at: '2026-12-02T11:05:00Z',
        },
        { id: 'rb_two', status: 'brand-new', handoff: '', error_code: 'new' },
        {
          id: 'rb_three',
          status: 'superseded',
          handoff: 'superseded',
          error_code: 'superseded',
        },
        null as unknown as DTOs.RemoteBuildV1,
      ],
    });

    expect(builds).toHaveLength(3);
    expect(builds[2]).toMatchObject({
      status: 'superseded',
      errorCode: 'superseded',
      active: false,
    });
    expect(builds[2]?.deploys).toEqual([
      {
        deploymentId: '',
        executionId: '',
        machineId: '',
        handoff: 'superseded',
        reused: false,
        message: '',
      },
    ]);
    expect(builds[0]).toMatchObject({
      status: 'failed',
      artifactId: '',
      active: false,
      shortCommit: 'db951b0',
      ref: 'main',
      failedStep: 'Build',
      logTail: 'error: exit 2',
      sizeBytes: null,
      at: '2026-12-02T11:05:00Z',
    });
    expect(builds[0]?.errorCode).toBe('build_failed');
    // An answer from before one build per artifact and platform keeps its
    // single deploy's handoff.
    expect(builds[0]?.deploys[0]?.handoff).toBe('stopped');
    expect(builds[1]).toMatchObject({
      status: 'unknown',
      errorCode: '',
      rawErrorCode: 'new',
      deploys: [],
      output: null,
      githubSeconds: null,
    });
    expect(toRemoteBuildList({ builds: null })).toEqual([]);
    expect(toRemoteBuildList(undefined)).toEqual([]);
  });

  it('reads one build per artifact and platform with its deploys', () => {
    const [build] = toRemoteBuildList({
      builds: [
        {
          id: 'rb_new',
          artifact_id: 812,
          status: 'succeeded',
          error_code: '',
          output: {
            provider: 'github_release',
            container_id: '214365870',
            container_name: 'dpanel-build-812',
            name: 'linux-amd64-glibc-ubuntu-24.04.tar.gz',
            id: '98765432',
            deleted_at: null,
            leftover: '',
          },
          github_build_seconds: 134,
          deploys: [
            {
              deployment_id: '530',
              execution_id: 'exe_1',
              machine_id: 88,
              handoff: 'prebuilt',
              reused: false,
              message: '',
            },
            {
              deployment_id: '531',
              execution_id: 'exe_2',
              machine_id: '89',
              handoff: 'server',
              reused: true,
              message:
                'The server did not install the build made on GitHub Actions (checksum_mismatch): …',
            },
            null as unknown as DTOs.RemoteBuildDeployV1,
          ],
        },
      ],
    });

    expect(build).toMatchObject({
      artifactId: '812',
      output: {
        release: 'dpanel-build-812',
        asset: 'linux-amd64-glibc-ubuntu-24.04.tar.gz',
        deleted: false,
        leftover: '',
      },
      githubSeconds: 134,
    });
    expect(build?.deploys).toEqual([
      {
        deploymentId: '530',
        executionId: 'exe_1',
        machineId: '88',
        handoff: 'prebuilt',
        reused: false,
        message: '',
      },
      {
        deploymentId: '531',
        executionId: 'exe_2',
        machineId: '89',
        handoff: 'server',
        reused: true,
        message:
          'The server did not install the build made on GitHub Actions (checksum_mismatch): …',
      },
    ]);
    expect(splitDuration(134)).toEqual({ minutes: 2, seconds: 14 });
  });

  it('marks a moving build as active', () => {
    expect(
      toRemoteBuildList({ builds: [{ id: 'rb', status: 'running' }] })[0]
        ?.active,
    ).toBe(true);
  });
});

describe('installErrorCodeOf', () => {
  it('reads the server code dPanel documents, and nothing else', () => {
    expect(
      installErrorCodeOf(
        'The server did not install the build made on GitHub Actions (checksum_mismatch): the file changed.',
      ),
    ).toBe('checksum_mismatch');
    expect(installErrorCodeOf('Something (not_a_code) happened')).toBe('');
    expect(installErrorCodeOf('')).toBe('');
  });
});
