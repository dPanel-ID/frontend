import { describe, expect, it } from 'vitest';

import type { DTOs } from '@/shared/api';
import { BaseResponseError } from '@/shared/libs/api-client/lib/error';

import {
  isBuildSettingsHidden,
  parseRunnerLabels,
  splitDuration,
  toBuildDraft,
  toBuildRefusal,
  toBuildSettingsPayload,
  toBuildSettingsView,
  toRemoteBuildList,
  toWorkflowFileView,
  toWorkflowPullRequestView,
  validateBuildDraft,
  workflowNextStep,
} from './build-location';

const SHA = '0123456789abcdef0123456789abcdef01234567';

const settingsDto: DTOs.BuildSettingsV1 = {
  application_id: '145',
  available: true,
  unavailable_reason: '',
  can_change: true,
  build_on: 'github_actions',
  fallback: 'none',
  runner_labels: { arm64: ['self-hosted', 'linux', 'arm64'] },
  default_runner_labels: {
    amd64: ['ubuntu-24.04'],
    arm64: ['ubuntu-24.04-arm'],
  },
  environment: 'dpanel-build',
  flavour: 'pinned',
  action_ref: `dPanel-ID/build-action@${SHA}`,
  allowed_job_workflow_refs: [],
  repository: {
    full_name: 'acme/shop',
    id: '1480614132',
    owner_id: '11455718',
    default_branch: 'main',
  },
  workflow: {
    path: '.github/workflows/dpanel-build.yml',
    version: 1,
    state: 'missing',
    message: 'The workflow file is not on main yet.',
    pull_request_url: '',
  },
  requirements: ['GitHub Actions is allowed for shop.'],
  admin_confirmed_by: 'acme-admin',
  admin_confirmed_at: '2026-12-02T10:59:00Z',
};

describe('toBuildSettingsView', () => {
  it('maps a full answer', () => {
    const view = toBuildSettingsView(settingsDto);

    expect(view.buildOn).toBe('github_actions');
    expect(view.fallback).toBe('none');
    expect(view.runnerLabels).toEqual({
      arm64: ['self-hosted', 'linux', 'arm64'],
    });
    expect(view.defaultBranch).toBe('main');
    expect(view.workflow.state).toBe('missing');
    expect(view.requirements).toEqual(['GitHub Actions is allowed for shop.']);
    expect(view.adminConfirmedBy).toBe('acme-admin');
    expect(view.adminConfirmedAt).toBe('2026-12-02T10:59:00Z');
  });

  it('falls back to the API defaults for missing, null and unknown values', () => {
    const view = toBuildSettingsView({
      build_on: 'somewhere',
      fallback: '',
      flavour: 'inline',
      runner_labels: null,
      workflow: { state: 'brand-new', pull_request_url: 'javascript:alert(1)' },
      requirements: null,
      repository: null,
    });

    expect(view).toMatchObject({
      available: false,
      canChange: false,
      buildOn: 'server',
      fallback: 'server',
      flavour: 'pinned',
      runnerLabels: {},
      requirements: [],
      repositoryName: '',
    });
    expect(view.workflow.state).toBe('unknown');
    expect(view.workflow.pullRequestUrl).toBe('');
    expect(view.workflow.path).toBe('.github/workflows/dpanel-build.yml');
    expect(toBuildSettingsView(null).buildOn).toBe('server');
  });
});

describe('parseRunnerLabels', () => {
  it.each([
    ['', { ok: true, labels: [] }],
    ['  ', { ok: true, labels: [] }],
    [
      '["self-hosted", "linux", "arm64"]',
      {
        ok: true,
        labels: ['self-hosted', 'linux', 'arm64'],
      },
    ],
    ['[self-hosted]', { ok: false, issue: 'runnerJson' }],
    ['"ubuntu-24.04"', { ok: false, issue: 'runnerList' }],
    ['[1, 2]', { ok: false, issue: 'runnerList' }],
    ['[]', { ok: false, issue: 'runnerCount' }],
    [
      JSON.stringify(Array.from({ length: 11 }, (_, i) => `l${i}`)),
      {
        ok: false,
        issue: 'runnerCount',
      },
    ],
    ['["has space"]', { ok: false, issue: 'runnerLabel' }],
    ['["a,b"]', { ok: false, issue: 'runnerLabel' }],
    ['[""]', { ok: false, issue: 'runnerLabel' }],
  ])('reads %s', (input, expected) => {
    expect(parseRunnerLabels(input)).toEqual(expected);
  });
});

describe('draft and payload', () => {
  const view = toBuildSettingsView(settingsDto);

  it('starts from the saved setting, labels as JSON text', () => {
    expect(toBuildDraft(view)).toEqual({
      buildOn: 'github_actions',
      fallback: 'none',
      runnerLabels: { amd64: '', arm64: '["self-hosted","linux","arm64"]' },
      environment: 'dpanel-build',
      flavour: 'pinned',
      actionRef: '',
    });
  });

  it('sends nothing when nothing changed', () => {
    expect(toBuildSettingsPayload(view, toBuildDraft(view))).toBeNull();
  });

  it('sends only the changed fields', () => {
    const draft = {
      ...toBuildDraft(view),
      buildOn: 'server' as const,
      runnerLabels: { amd64: '["ubuntu-22.04"]', arm64: '' },
    };

    expect(toBuildSettingsPayload(view, draft)).toEqual({
      build_on: 'server',
      runner_labels: { amd64: ['ubuntu-22.04'], arm64: [] },
    });
  });

  it('sends the action of a fork', () => {
    const draft = {
      ...toBuildDraft(view),
      flavour: 'fork' as const,
      actionRef: `acme/build-action@${SHA}`,
    };

    expect(validateBuildDraft(draft)).toEqual({});
    expect(toBuildSettingsPayload(view, draft)).toEqual({
      flavour: 'fork',
      action_ref: `acme/build-action@${SHA}`,
    });
  });

  it('names every field that cannot be saved', () => {
    const draft = {
      ...toBuildDraft(view),
      runnerLabels: { amd64: '[ubuntu', arm64: '["ok"]' },
      environment: 'bad"name',
      flavour: 'fork' as const,
      actionRef: 'acme/build-action@main',
    };

    expect(validateBuildDraft(draft)).toEqual({
      'runnerLabels.amd64': 'runnerJson',
      environment: 'environment',
      actionRef: 'actionRef',
    });
  });
});

describe('workflow', () => {
  it('picks the one next step', () => {
    const workflow = toBuildSettingsView(settingsDto).workflow;

    expect(workflowNextStep(workflow)).toBe('open_pull_request');
    expect(workflowNextStep({ ...workflow, state: 'outdated' })).toBe(
      'open_pull_request',
    );
    expect(
      workflowNextStep({
        ...workflow,
        state: 'pending_pr',
        pullRequestUrl: 'https://github.com/acme/shop/pull/12',
      }),
    ).toBe('review_pull_request');
    expect(workflowNextStep({ ...workflow, state: 'pending_pr' })).toBe('none');
    expect(workflowNextStep({ ...workflow, state: 'ready' })).toBe('none');
  });

  it('maps a manual delivery with the file to copy', () => {
    expect(
      toWorkflowPullRequestView(
        {
          delivery: 'manual',
          reason:
            'The dPanel GitHub app may not open pull requests on acme/shop.',
          content: '# Managed by dPanel. Version 1.\n',
          path: '',
        },
        '.github/workflows/dpanel-build.yml',
      ),
    ).toEqual({
      delivery: 'manual',
      pullRequestUrl: '',
      reason: 'The dPanel GitHub app may not open pull requests on acme/shop.',
      file: {
        path: '.github/workflows/dpanel-build.yml',
        content: '# Managed by dPanel. Version 1.\n',
      },
    });
  });

  it('treats a pull request answer without a link as manual', () => {
    expect(
      toWorkflowPullRequestView({ delivery: 'pull_request' }, 'x.yml').delivery,
    ).toBe('manual');
    expect(toWorkflowFileView({ content: '' }, 'x.yml')).toBeNull();
  });
});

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

describe('toBuildRefusal', () => {
  const refused = (error: string, reason?: string) =>
    new BaseResponseError({ code: 403, status: 'failed', error, reason });

  it('keeps the plain error and picks the next step by reason', () => {
    expect(
      toBuildRefusal(
        refused('Connect your GitHub account …', 'github_not_connected'),
        'fallback',
      ),
    ).toEqual({
      message: 'Connect your GitHub account …',
      reason: 'github_not_connected',
      action: 'connect_github',
    });
    expect(
      toBuildRefusal(
        refused(
          'Install the dPanel GitHub app on acme first.',
          'app_not_installed',
        ),
        'fallback',
      ).action,
    ).toBe('install_github_app');
    expect(
      toBuildRefusal(
        refused('Only an admin …', 'repository_admin_required'),
        'fallback',
      ),
    ).toMatchObject({ reason: 'repository_admin_required', action: null });
  });

  it('ignores unknown reasons and never reads the wording', () => {
    expect(
      toBuildRefusal(refused('Connect your GitHub account …'), 'fallback'),
    ).toEqual({
      message: 'Connect your GitHub account …',
      reason: '',
      action: null,
    });
    expect(
      toBuildRefusal(refused('x', 'brand_new_code'), 'fallback').reason,
    ).toBe('');
  });

  it('falls back to our sentence when the call never reached the API', () => {
    expect(toBuildRefusal(new Error('Network Error'), 'fallback')).toEqual({
      message: 'fallback',
      reason: '',
      action: null,
    });
  });
});

describe('isBuildSettingsHidden', () => {
  const failure = (code: number) => ({
    kind: 'api' as const,
    error: new BaseResponseError({ code, status: 'failed', error: 'x' }),
  });

  it('hides the card where the API has no setting or denies it', () => {
    expect(isBuildSettingsHidden(failure(404))).toBe(true);
    expect(isBuildSettingsHidden(failure(403))).toBe(true);
    expect(isBuildSettingsHidden(failure(500))).toBe(false);
  });
});
