// @vitest-environment jsdom

import {
  cleanup,
  render,
  screen,
} from '@testing-library/react/dist/@testing-library/react.pure.esm.js';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { BaseResponseError } from '@/shared/libs/api-client/lib/error';

import RemoteBuilds from '.';

vi.mock('@/services/i18n', () => ({
  useDevetekTranslations:
    (namespace?: string) => (key: string, values?: Record<string, unknown>) =>
      `${namespace ? `${namespace}.` : ''}${key}${values ? ` ${JSON.stringify(values)}` : ''}`,
  useDevetekLocale: () => 'en',
}));

vi.mock('../../-model/events', () => ({ useSubscribe: vi.fn() }));

let builds: { $status: string } & Record<string, unknown> = {
  $status: 'initial',
};

vi.mock('@/shared/api', () => ({
  ApiApplication: {
    RemoteBuilds: { $Id: { useGet: () => [builds, vi.fn()] } },
  },
}));

const NS = 'page.applicationDetail.remoteBuilds';

afterEach(() => {
  cleanup();
});

describe('RemoteBuilds', () => {
  it('shows how each build went and what each deploy did with it', () => {
    builds = {
      $status: 'success',
      builds: [
        {
          id: 'rb_failed',
          status: 'failed',
          error_code: 'build_failed',
          message: 'The build step Build failed on GitHub.',
          commit: 'db951b0d96b1f8ad5dfa18901f4e63f81ce52c44',
          ref: 'refs/heads/main',
          target_key: 'linux/amd64/glibc/ubuntu/24.04',
          runner_labels: ['ubuntu-24.04'],
          run_url: 'https://github.com/acme/shop/actions/runs/46868171331',
          failed_step: 'Build',
          log_tail: 'npm ERR! missing script: build',
          github_build_seconds: 42,
          finished_at: '2026-12-02T11:05:00Z',
          deploys: [
            {
              deployment_id: '530',
              machine_id: '88',
              handoff: 'stopped',
              message: 'The build failed, so the deploy stopped.',
            },
          ],
        },
        {
          id: 'rb_ok',
          status: 'succeeded',
          size_bytes: 48211337,
          github_build_seconds: 134,
          output: {
            container_name: 'dpanel-build-812',
            name: 'linux-amd64-glibc-ubuntu-24.04.tar.gz',
          },
          deploys: [
            { deployment_id: '531', machine_id: '89', handoff: 'prebuilt' },
            {
              deployment_id: '532',
              machine_id: '90',
              handoff: 'server',
              reused: true,
              message:
                'The server did not install the build made on GitHub Actions (checksum_mismatch): the file changed.',
            },
            { deployment_id: '533', machine_id: '91', handoff: '' },
          ],
        },
        {
          id: 'rb_old',
          status: 'superseded',
          error_code: 'superseded',
          deploys: [{ deployment_id: '529', handoff: 'superseded' }],
        },
        // An answer from before one build per artifact and platform.
        { id: 'rb_legacy', status: 'stalled', handoff: 'server', run_url: '' },
      ],
    };
    render(<RemoteBuilds applicationId="145" />);

    expect(screen.getByText(`${NS}.status.failed`)).toBeTruthy();
    expect(screen.getByText(`${NS}.handoff.stopped`)).toBeTruthy();
    expect(screen.getByText(`${NS}.handoff.prebuilt`)).toBeTruthy();
    expect(screen.getAllByText(`${NS}.handoff.server`)).toHaveLength(2);
    expect(screen.getByText(`${NS}.handoff.pending`)).toBeTruthy();
    expect(screen.getByText(`${NS}.handoff.superseded`)).toBeTruthy();
    expect(screen.getByText(`${NS}.deploys.reused`)).toBeTruthy();
    expect(
      screen.getByText(`${NS}.deploys.deployment {"id":"532"}`),
    ).toBeTruthy();
    expect(screen.getByText(`${NS}.deploys.server {"id":"90"}`)).toBeTruthy();
    expect(
      screen.getByText(
        'The server did not install the build made on GitHub Actions (checksum_mismatch): the file changed.',
      ),
    ).toBeTruthy();

    // The reason code, with its next step.
    expect(screen.getByText('build_failed')).toBeTruthy();
    expect(screen.getByText(`${NS}.errorHint.build_failed`)).toBeTruthy();
    expect(screen.queryByText(`${NS}.errorHint.superseded`)).toBeNull();

    // Where the build is kept, and the time GitHub took.
    expect(
      screen.getByText('linux-amd64-glibc-ubuntu-24.04.tar.gz'),
    ).toBeTruthy();
    expect(
      screen.getByText(`${NS}.output.inRelease {"release":"dpanel-build-812"}`),
    ).toBeTruthy();
    expect(
      screen.getByText(`${NS}.duration.minutes {"minutes":2,"seconds":14}`),
    ).toBeTruthy();
    expect(
      screen.getByText(`${NS}.duration.seconds {"seconds":42}`),
    ).toBeTruthy();

    expect(screen.getByText('npm ERR! missing script: build')).toBeTruthy();
    expect(screen.getByText(`${NS}.sizeMb {"size":"46.0"}`)).toBeTruthy();
    const links = screen.getAllByRole('link', { name: `${NS}.openRun` });
    expect(links).toHaveLength(1);
  });

  it('shows nothing for an application without builds on GitHub', () => {
    builds = { $status: 'success', builds: [] };
    const empty = render(<RemoteBuilds applicationId="145" />);
    expect(empty.container.innerHTML).toBe('');
    empty.unmount();

    builds = {
      $status: 'failed',
      kind: 'api',
      error: new BaseResponseError({ code: 404, status: 'failed', error: 'x' }),
    };
    const missing = render(<RemoteBuilds applicationId="145" />);
    expect(missing.container.innerHTML).toBe('');
  });
});
