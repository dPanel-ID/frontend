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
  it('shows how each build went and what the deploy did with it', () => {
    builds = {
      $status: 'success',
      builds: [
        {
          id: 'rb_failed',
          status: 'failed',
          handoff: 'stopped',
          error_code: 'build_failed',
          message: 'The build step Build failed on GitHub.',
          commit: 'db951b0d96b1f8ad5dfa18901f4e63f81ce52c44',
          ref: 'refs/heads/main',
          target_key: 'linux/amd64/glibc/ubuntu-24.04',
          runner_labels: ['ubuntu-24.04'],
          run_url: 'https://github.com/acme/shop/actions/runs/46868171331',
          failed_step: 'Build',
          log_tail: 'npm ERR! missing script: build',
          finished_at: '2026-12-02T11:05:00Z',
        },
        {
          id: 'rb_fallback',
          status: 'stalled',
          handoff: 'server',
          run_url: '',
        },
        {
          id: 'rb_ok',
          status: 'succeeded',
          handoff: 'prebuilt',
          size_bytes: 48211337,
        },
        {
          id: 'rb_old',
          status: 'superseded',
          handoff: 'superseded',
          error_code: 'superseded',
        },
      ],
    };
    render(<RemoteBuilds applicationId="145" />);

    expect(screen.getByText(`${NS}.status.failed`)).toBeTruthy();
    expect(screen.getByText(`${NS}.handoff.stopped`)).toBeTruthy();
    expect(screen.getByText(`${NS}.handoff.server`)).toBeTruthy();
    expect(screen.getByText(`${NS}.handoff.prebuilt`)).toBeTruthy();
    expect(screen.getByText(`${NS}.errorHint.build_failed`)).toBeTruthy();
    expect(screen.queryByText(`${NS}.errorHint.superseded`)).toBeNull();
    // A replaced build says so once, not twice.
    expect(screen.getByText(`${NS}.status.superseded`)).toBeTruthy();
    expect(screen.queryByText(`${NS}.handoff.superseded`)).toBeNull();
    expect(
      screen.getByText('The build step Build failed on GitHub.'),
    ).toBeTruthy();
    expect(screen.getByText('Build')).toBeTruthy();
    expect(screen.getByText('npm ERR! missing script: build')).toBeTruthy();
    expect(screen.getByText(`${NS}.sizeMb {"size":"46.0"}`)).toBeTruthy();

    const links = screen.getAllByRole('link', { name: `${NS}.openRun` });
    expect(links).toHaveLength(1);
    expect(links[0]?.getAttribute('href')).toBe(
      'https://github.com/acme/shop/actions/runs/46868171331',
    );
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
