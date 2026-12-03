// @vitest-environment jsdom

import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react/dist/@testing-library/react.pure.esm.js';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { BaseResponseError } from '@/shared/libs/api-client/lib/error';
import { Dialog, DialogPortal } from '@/shared/presentation/atoms/Dialog';

import type { ArtifactLogsModalProps } from '../rules/types';

import ArtifactLogsModal from '.';

vi.mock('@/services/i18n', () => ({
  useDevetekTranslations:
    (namespace?: string) => (key: string, values?: Record<string, unknown>) =>
      `${namespace ? `${namespace}.` : ''}${key}${values ? ` ${JSON.stringify(values)}` : ''}`,
  useDevetekLocale: () => 'en',
}));

// The log output reads its own endpoint; it has its own tests.
vi.mock('./BuildLogOutput', () => ({
  default: () => <div data-testid="log-output" />,
}));

let remoteBuilds: Record<string, unknown> = { $status: 'initial' };
let buildProgress: Record<string, unknown> = { $status: 'initial' };
const remoteParams = vi.fn();

vi.mock('@/shared/api', () => ({
  ApiApplication: {
    RemoteBuilds: {
      $Id: {
        useGet: (params: unknown) => {
          remoteParams(params);
          return [remoteBuilds, vi.fn()];
        },
      },
    },
    BuildProgress: { $Id: { useGet: () => [buildProgress, vi.fn()] } },
  },
}));

const RB = 'page.applicationDetail.remoteBuilds';
const BD = 'page.applicationDetail.releases.buildDetails';
const RL = 'page.applicationDetail.releases';

const serverStages = {
  $status: 'success',
  status: 'succeeded',
  stages: [
    {
      key: 'deploy',
      kind: 'deploy',
      status: 'succeeded',
      started_at: '2026-12-02T11:03:00Z',
      finished_at: '2026-12-02T11:03:20Z',
      steps: [],
    },
  ],
};

const baseProps: ArtifactLogsModalProps = {
  applicationId: '145',
  artifactId: '812',
  serverId: '88',
  commitHead: 'db951b0d96b1f8ad5dfa18901f4e63f81ce52c44',
  branch: 'main',
  buildStatus: 'ready',
  buildSeconds: 95,
  deploys: [
    {
      deploymentId: '530',
      serverId: '88',
      serverName: 'web-1',
      status: 'ready',
    },
    {
      deploymentId: '532',
      serverId: '90',
      serverName: 'web-3',
      status: 'ready',
    },
  ],
};

function renderModal(props: Partial<ArtifactLogsModalProps> = {}) {
  const onOpenChange = vi.fn();
  render(
    <Dialog open onOpenChange={onOpenChange}>
      <DialogPortal>
        <ArtifactLogsModal {...baseProps} {...props} />
      </DialogPortal>
    </Dialog>,
  );
  return { onOpenChange };
}

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('ArtifactLogsModal on GitHub Actions', () => {
  it('shows the build, its deploys and the GitHub phase before the server', () => {
    remoteBuilds = {
      $status: 'success',
      builds: [
        {
          id: 'rb_amd',
          artifact_id: '812',
          status: 'succeeded',
          target_key: 'linux/amd64/glibc/ubuntu/24.04',
          runner_labels: ['ubuntu-24.04'],
          run_url: 'https://github.com/acme/shop/actions/runs/1',
          size_bytes: 48211337,
          github_build_seconds: 134,
          output: {
            container_name: 'dpanel-build-812',
            name: 'linux-amd64-glibc-ubuntu-24.04.tar.gz',
          },
          deploys: [
            { deployment_id: '530', machine_id: '88', handoff: 'prebuilt' },
            {
              deployment_id: '532',
              machine_id: '90',
              handoff: 'server',
              message:
                'The server did not install the build made on GitHub Actions (checksum_mismatch): the file changed.',
            },
          ],
        },
      ],
    };
    buildProgress = serverStages;

    renderModal();

    // Only the builds of this artifact are read.
    expect(remoteParams).toHaveBeenCalledWith(
      expect.objectContaining({ applicationId: '145', artifactId: '812' }),
    );

    const dialog = screen.getByRole('dialog');
    expect(
      within(dialog).getByText(`${RL}.builtOn.github_actions`),
    ).toBeTruthy();
    expect(within(dialog).getByText('db951b0')).toBeTruthy();
    expect(within(dialog).getByText('main')).toBeTruthy();
    expect(within(dialog).getByText(`${BD}.overall.succeeded`)).toBeTruthy();

    // The build's facts.
    expect(screen.getByText('linux/amd64/glibc/ubuntu/24.04')).toBeTruthy();
    expect(screen.getByText('ubuntu-24.04')).toBeTruthy();
    expect(screen.getByText(`${RB}.output.label`)).toBeTruthy();
    expect(screen.getByText(`${RB}.githubTime`)).toBeTruthy();
    expect(
      screen
        .getAllByRole('link', { name: new RegExp(`${RB}.openRun`) })
        .every(
          (link) =>
            link.getAttribute('href') ===
            'https://github.com/acme/shop/actions/runs/1',
        ),
    ).toBe(true);

    // Each deploy, the fallback with its code and next step.
    const deploys = screen.getByRole('list', { name: `${BD}.deploys.title` });
    const rows = within(deploys).getAllByRole('listitem');
    expect(rows).toHaveLength(2);
    expect(within(rows[0]!).getByText('web-1')).toBeTruthy();
    expect(rows[0]!.getAttribute('aria-current')).toBe('true');
    expect(within(rows[0]!).getByText(`${RB}.handoff.prebuilt`)).toBeTruthy();
    expect(within(rows[1]!).getByText(`${RB}.handoff.server`)).toBeTruthy();
    expect(within(rows[1]!).getByText('checksum_mismatch')).toBeTruthy();
    expect(
      within(rows[1]!).getByText(`${RB}.installHint.checksum_mismatch`),
    ).toBeTruthy();

    // The GitHub phase comes first, then the server installs the build.
    expect(screen.getAllByText(`${BD}.timeline.github`).length).toBeGreaterThan(
      0,
    );
    expect(screen.getByText(`${BD}.timeline.prebuilt`)).toBeTruthy();
    expect(
      screen.getByText(
        'page.applicationDetail.releases.buildProgress.stages.deploy',
      ),
    ).toBeTruthy();
  });

  it('says when the server built it itself', () => {
    buildProgress = serverStages;
    renderModal({ serverId: '90' });

    expect(screen.getByText(`${BD}.timeline.fallback`)).toBeTruthy();
    expect(screen.queryByText(`${BD}.timeline.prebuilt`)).toBeNull();
  });
});

describe('ArtifactLogsModal on the server', () => {
  it('shows the same layout and hides what does not apply', () => {
    remoteBuilds = { $status: 'success', builds: [] };
    buildProgress = serverStages;

    renderModal();

    expect(screen.getByText(`${RL}.builtOn.server`)).toBeTruthy();
    // Where it ran is the server; GitHub-only facts are left out.
    expect(screen.getByText(`${BD}.build.where`)).toBeTruthy();
    expect(screen.getAllByText('web-1').length).toBeGreaterThan(0);
    expect(screen.getByText(`${BD}.build.time`)).toBeTruthy();
    for (const key of [
      'target',
      'size',
      'output.label',
      'githubTime',
      'openRun',
    ]) {
      expect(screen.queryByText(`${RB}.${key}`)).toBeNull();
    }
    expect(screen.queryByText(`${BD}.timeline.github`)).toBeNull();
    expect(screen.queryByRole('link')).toBeNull();

    // Each release with its outcome.
    const deploys = screen.getByRole('list', { name: `${BD}.deploys.title` });
    expect(within(deploys).getAllByRole('listitem')).toHaveLength(2);
    expect(
      within(deploys).getAllByText(`${BD}.deploys.outcome.ready`),
    ).toHaveLength(2);
  });

  it('treats a dPanel without builds on GitHub Actions as server builds', () => {
    remoteBuilds = {
      $status: 'failed',
      kind: 'api',
      error: new BaseResponseError({ code: 404, status: 'failed', error: 'x' }),
    };
    buildProgress = serverStages;

    renderModal();
    expect(screen.queryByText(`${BD}.failed`)).toBeNull();
  });
});

describe('ArtifactLogsModal accessibility', () => {
  it('is a labelled dialog with labelled tabs and a named close button', () => {
    remoteBuilds = { $status: 'success', builds: [] };
    buildProgress = serverStages;

    const { onOpenChange } = renderModal();

    const dialog = screen.getByRole('dialog');
    const titleId = dialog.getAttribute('aria-labelledby');
    expect(titleId && document.getElementById(titleId)?.textContent).toBe(
      `${RL}.artifactLogsTitle`,
    );
    expect(dialog.getAttribute('aria-describedby')).toBeTruthy();

    const tabs = screen.getByRole('tablist', { name: `${BD}.tabsLabel` });
    expect(within(tabs).getAllByRole('tab')).toHaveLength(2);
    expect(screen.getByRole('tabpanel')).toBeTruthy();

    expect(
      screen
        .getByRole('button', { name: `${BD}.copyCommit` })
        .getAttribute('title'),
    ).toBe(`${BD}.copyCommit`);

    fireEvent.click(screen.getByRole('button', { name: `${BD}.close` }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('closes on Escape', () => {
    remoteBuilds = { $status: 'success', builds: [] };
    buildProgress = serverStages;

    const { onOpenChange } = renderModal();
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('shows shimmers, then a retry when the build cannot be read', () => {
    remoteBuilds = { $status: 'loading' };
    buildProgress = { $status: 'loading' };
    renderModal();
    expect(screen.queryByText(`${RL}.builtOn.server`)).toBeNull();
    cleanup();

    remoteBuilds = {
      $status: 'failed',
      kind: 'api',
      error: new BaseResponseError({ code: 500, status: 'failed', error: 'x' }),
    };
    buildProgress = serverStages;
    renderModal();
    expect(screen.getByText(`${BD}.failed`)).toBeTruthy();
    expect(screen.queryByText(`${RL}.builtOn.server`)).toBeNull();
  });
});
