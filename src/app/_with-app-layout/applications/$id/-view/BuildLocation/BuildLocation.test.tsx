// @vitest-environment jsdom

import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react/dist/@testing-library/react.pure.esm.js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { DTOs } from '@/shared/api';
import { BaseResponseError } from '@/shared/libs/api-client/lib/error';

import BuildLocation from '.';

vi.mock('@/services/i18n', () => ({
  useDevetekTranslations:
    (namespace?: string) => (key: string, values?: Record<string, unknown>) =>
      `${namespace ? `${namespace}.` : ''}${key}${values ? ` ${JSON.stringify(values)}` : ''}`,
  useDevetekLocale: () => 'en',
}));

const { doGetWorkflow, doPostPullRequest, doPut, emit, refresh, toaster } =
  vi.hoisted(() => ({
    emit: vi.fn(),
    doPut: vi.fn(),
    doGetWorkflow: vi.fn(),
    doPostPullRequest: vi.fn(),
    refresh: vi.fn(),
    toaster: vi.fn(),
  }));

vi.mock('@/services/toaster', () => ({ useToaster: () => [toaster] }));
vi.mock('../../-model/events', () => ({ useEmit: () => emit }));

let settings: { $status: string } & Record<string, unknown> = {
  $status: 'initial',
};

vi.mock('@/shared/api', () => ({
  ApiApplication: {
    BuildSettings: {
      $Id: { useGet: () => [settings, refresh], doPut },
    },
    BuildWorkflow: {
      $Id: { doGet: doGetWorkflow },
      PullRequest: { $Id: { doPost: doPostPullRequest } },
    },
  },
}));

const NS = 'page.applicationDetail.buildLocation';
const SHA = '0123456789abcdef0123456789abcdef01234567';
const WORKFLOW = '# Managed by dPanel. Version 1.\nname: dPanel build\n';

function answer(overrides: Partial<DTOs.BuildSettingsV1> = {}) {
  return {
    $status: 'success',
    available: true,
    unavailable_reason: '',
    can_change: true,
    build_on: 'server',
    fallback: 'server',
    runner_labels: {},
    default_runner_labels: {
      amd64: ['ubuntu-24.04'],
      arm64: ['ubuntu-24.04-arm'],
    },
    environment: '',
    flavour: 'pinned',
    action_ref: `dPanel-ID/build-action@${SHA}`,
    repository: { full_name: 'acme/shop', default_branch: 'main' },
    workflow: {
      path: '.github/workflows/dpanel-build.yml',
      version: 1,
      state: 'unknown',
      message: '',
      pull_request_url: '',
    },
    requirements: [
      'The dPanel GitHub app is installed on acme with access to shop.',
      'GitHub Actions is allowed for shop.',
    ],
    ...overrides,
  };
}

const radio = (name: string) =>
  screen.getByRole('radio', { name: new RegExp(name.replace('.', '\\.')) });

beforeEach(() => {
  settings = answer();
  doPut.mockResolvedValue(answer());
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('BuildLocation', () => {
  it('shows both places with the saved one chosen', () => {
    render(<BuildLocation applicationId="145" />);

    expect(screen.getByRole('radiogroup')).toBeTruthy();
    expect(
      radio(`${NS}.options.server.title`).getAttribute('aria-checked'),
    ).toBe('true');
    expect(
      radio(`${NS}.options.githubActions.title`).getAttribute('aria-checked'),
    ).toBe('false');
    expect(
      screen.getByText(`${NS}.options.githubActions.description`),
    ).toBeTruthy();
    // Nothing about GitHub until GitHub Actions is chosen.
    expect(screen.queryByText(`${NS}.fallback.title`)).toBeNull();
  });

  it('shows a shimmer while loading and nothing where the API has no setting', () => {
    settings = { $status: 'loading' };
    const { container, unmount } = render(
      <BuildLocation applicationId="145" />,
    );
    expect(container.querySelector('.animate-pulse')).toBeTruthy();
    unmount();

    settings = {
      $status: 'failed',
      kind: 'api',
      error: new BaseResponseError({ code: 404, status: 'failed', error: 'x' }),
    };
    const hidden = render(<BuildLocation applicationId="145" />);
    expect(hidden.container.innerHTML).toBe('');
  });

  it('disables GitHub Actions with the reason when it is not available', () => {
    settings = answer({
      available: false,
      unavailable_reason: 'This application is not on GitHub.',
    });
    render(<BuildLocation applicationId="145" />);

    expect(
      (radio(`${NS}.options.githubActions.title`) as HTMLButtonElement)
        .disabled,
    ).toBe(true);
    expect(screen.getByText('This application is not on GitHub.')).toBeTruthy();
    expect(
      (radio(`${NS}.options.server.title`) as HTMLButtonElement).disabled,
    ).toBe(false);
  });

  it('is read-only for someone who may not change it', () => {
    settings = answer({ can_change: false, build_on: 'github_actions' });
    render(<BuildLocation applicationId="145" />);

    expect(screen.getByText(`${NS}.readOnly`)).toBeTruthy();
    for (const element of screen.getAllByRole('radio')) {
      expect((element as HTMLButtonElement).disabled).toBe(true);
    }
    expect(
      screen.queryByRole('button', { name: `${NS}.save.action` }),
    ).toBeNull();
    expect(
      screen.queryByRole('button', { name: /addByPullRequest/ }),
    ).toBeNull();
  });

  it('saves the switch to GitHub Actions and says so', async () => {
    render(<BuildLocation applicationId="145" />);
    const save = screen.getByRole('button', { name: `${NS}.save.action` });
    expect((save as HTMLButtonElement).disabled).toBe(true);

    fireEvent.click(radio(`${NS}.options.githubActions.title`));
    expect(screen.getByText(`${NS}.fallback.title`)).toBeTruthy();
    expect(screen.getByText(`${NS}.workflow.notSaved`)).toBeTruthy();
    expect(
      screen.getByText('GitHub Actions is allowed for shop.'),
    ).toBeTruthy();

    await act(async () => {
      fireEvent.click(save);
      await Promise.resolve();
    });

    expect(doPut).toHaveBeenCalledWith({
      applicationId: '145',
      payload: { build_on: 'github_actions' },
    });
    expect(refresh).toHaveBeenCalled();
    expect(toaster).toHaveBeenCalledWith(
      expect.objectContaining({
        variant: 'success',
        message: `${NS}.save.saved.github_actions`,
      }),
    );
  });

  it('shows the refusal of a save', async () => {
    doPut.mockResolvedValue({
      $status: 'failed',
      kind: 'api',
      error: new BaseResponseError({
        code: 422,
        status: 'failed',
        error: 'Install the dPanel GitHub app on acme first.',
      }),
    });
    render(<BuildLocation applicationId="145" />);

    fireEvent.click(radio(`${NS}.options.githubActions.title`));
    await act(async () => {
      fireEvent.click(
        screen.getByRole('button', { name: `${NS}.save.action` }),
      );
      await Promise.resolve();
    });

    expect(screen.getByRole('alert').textContent).toBe(
      'Install the dPanel GitHub app on acme first.',
    );
    expect(refresh).not.toHaveBeenCalled();
  });

  it('refuses runner labels that are not a JSON list', () => {
    settings = answer({ build_on: 'github_actions' });
    render(<BuildLocation applicationId="145" />);

    fireEvent.click(
      screen.getByRole('button', { name: new RegExp(`${NS}.advanced.title`) }),
    );
    const input = screen.getByLabelText(`${NS}.advanced.runners.arm64`);
    fireEvent.change(input, { target: { value: '[self-hosted, arm64' } });

    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(screen.getByText(`${NS}.advanced.issues.runnerJson`)).toBeTruthy();
    expect(
      screen.getByRole<HTMLButtonElement>('button', {
        name: `${NS}.save.action`,
      }).disabled,
    ).toBe(true);

    fireEvent.change(input, {
      target: { value: '["self-hosted", "linux", "arm64"]' },
    });
    expect(input.getAttribute('aria-invalid')).toBeNull();
    expect(
      screen.getByRole<HTMLButtonElement>('button', {
        name: `${NS}.save.action`,
      }).disabled,
    ).toBe(false);
  });

  it('shows the file to copy when dPanel may not open a pull request', async () => {
    settings = answer({
      build_on: 'github_actions',
      workflow: {
        path: '.github/workflows/dpanel-build.yml',
        version: 1,
        state: 'missing',
        message: 'The workflow file is not on main yet.',
        pull_request_url: '',
      },
    });
    doPostPullRequest.mockResolvedValue({
      $status: 'success',
      delivery: 'manual',
      reason: 'The dPanel GitHub app may not open pull requests on acme/shop.',
      path: '.github/workflows/dpanel-build.yml',
      content: WORKFLOW,
    });
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });

    render(<BuildLocation applicationId="145" />);
    expect(
      screen.getByText('The workflow file is not on main yet.'),
    ).toBeTruthy();
    expect(screen.getByText(`${NS}.workflow.state.missing`)).toBeTruthy();

    await act(async () => {
      fireEvent.click(
        screen.getByRole('button', { name: `${NS}.workflow.addByPullRequest` }),
      );
      await Promise.resolve();
    });

    expect(doPostPullRequest).toHaveBeenCalledWith({ applicationId: '145' });
    expect(
      screen.getByText(
        'The dPanel GitHub app may not open pull requests on acme/shop.',
      ),
    ).toBeTruthy();
    expect(
      screen.getByLabelText(`${NS}.workflow.file.contentLabel`).textContent,
    ).toBe(WORKFLOW);

    await act(async () => {
      fireEvent.click(
        screen.getByRole('button', { name: `${NS}.workflow.file.copy` }),
      );
      await Promise.resolve();
    });
    expect(writeText).toHaveBeenCalledWith(WORKFLOW);
    expect(screen.getByText(`${NS}.workflow.file.copied`)).toBeTruthy();
  });

  it('asks for an update when the workflow file is an older version', async () => {
    settings = answer({
      build_on: 'github_actions',
      workflow: {
        path: '.github/workflows/dpanel-build.yml',
        version: 2,
        state: 'outdated',
        message: '',
        pull_request_url: '',
      },
    });
    doGetWorkflow.mockResolvedValue({
      $status: 'success',
      path: '.github/workflows/dpanel-build.yml',
      version: 2,
      content: WORKFLOW,
    });
    render(<BuildLocation applicationId="145" />);

    expect(screen.getByText(`${NS}.workflow.state.outdated`)).toBeTruthy();
    expect(screen.getByText(`${NS}.workflow.stateHint.outdated`)).toBeTruthy();
    expect(
      screen.getByRole('button', {
        name: `${NS}.workflow.updateByPullRequest`,
      }),
    ).toBeTruthy();

    // The copy-paste path is there too.
    await act(async () => {
      fireEvent.click(
        screen.getByRole('button', { name: `${NS}.workflow.showFile` }),
      );
      await Promise.resolve();
    });
    expect(
      screen.getByLabelText(`${NS}.workflow.file.contentLabel`).textContent,
    ).toBe(WORKFLOW);
  });

  it('links to an open pull request', () => {
    settings = answer({
      build_on: 'github_actions',
      workflow: {
        path: '.github/workflows/dpanel-build.yml',
        version: 1,
        state: 'pending_pr',
        message: '',
        pull_request_url: 'https://github.com/acme/shop/pull/12',
      },
    });
    render(<BuildLocation applicationId="145" />);

    expect(
      screen
        .getByRole('link', { name: `${NS}.workflow.openPullRequest` })
        .getAttribute('href'),
    ).toBe('https://github.com/acme/shop/pull/12');
    expect(
      screen.queryByRole('button', { name: `${NS}.workflow.addByPullRequest` }),
    ).toBeNull();
  });

  it('offers to connect GitHub on the github_not_connected reason', async () => {
    doPut.mockResolvedValue({
      $status: 'failed',
      kind: 'api',
      error: new BaseResponseError({
        code: 403,
        status: 'failed',
        error:
          'Connect your GitHub account in dPanel with an account that administers acme/shop, then try again.',
        reason: 'github_not_connected',
      }),
    });
    render(<BuildLocation applicationId="145" />);

    fireEvent.click(radio(`${NS}.options.githubActions.title`));
    expect(screen.getByText(`${NS}.adminProof`)).toBeTruthy();
    await act(async () => {
      fireEvent.click(
        screen.getByRole('button', { name: `${NS}.save.action` }),
      );
      await Promise.resolve();
    });

    expect(screen.getByRole('alert').textContent).toContain(
      'Connect your GitHub account in dPanel with an account that administers acme/shop',
    );
    expect(screen.getByText(`${NS}.refusal.github_not_connected`)).toBeTruthy();
    fireEvent.click(
      screen.getByRole('button', { name: `${NS}.save.connectGithub` }),
    );
    expect(emit).toHaveBeenCalledWith(
      '@applications::detail/github-login',
      null,
    );
  });

  it('shows a repository admin refusal as is, with its next step', async () => {
    const message =
      'Only an admin of the GitHub repository acme/shop can turn GitHub Actions builds on or choose their runners.';
    doPut.mockResolvedValue({
      $status: 'failed',
      kind: 'api',
      error: new BaseResponseError({
        code: 403,
        status: 'failed',
        error: message,
        reason: 'repository_admin_required',
      }),
    });
    render(<BuildLocation applicationId="145" />);

    fireEvent.click(radio(`${NS}.options.githubActions.title`));
    await act(async () => {
      fireEvent.click(
        screen.getByRole('button', { name: `${NS}.save.action` }),
      );
      await Promise.resolve();
    });

    expect(screen.getByText(message)).toBeTruthy();
    expect(
      screen.getByText(`${NS}.refusal.repository_admin_required`),
    ).toBeTruthy();
    expect(
      screen.queryByRole('button', { name: `${NS}.save.connectGithub` }),
    ).toBeNull();
  });

  it('never reads the wording: no reason, no connect button', async () => {
    doPut.mockResolvedValue({
      $status: 'failed',
      kind: 'api',
      error: new BaseResponseError({
        code: 403,
        status: 'failed',
        error: 'Connect your GitHub account in dPanel, then try again.',
      }),
    });
    render(<BuildLocation applicationId="145" />);

    fireEvent.click(radio(`${NS}.options.githubActions.title`));
    await act(async () => {
      fireEvent.click(
        screen.getByRole('button', { name: `${NS}.save.action` }),
      );
      await Promise.resolve();
    });

    expect(screen.getByRole('alert').textContent).toBe(
      'Connect your GitHub account in dPanel, then try again.',
    );
    expect(
      screen.queryByRole('button', { name: `${NS}.save.connectGithub` }),
    ).toBeNull();
  });

  it('shows the next step when the pull request is refused', async () => {
    settings = answer({
      build_on: 'github_actions',
      workflow: {
        path: '.github/workflows/dpanel-build.yml',
        version: 1,
        state: 'missing',
        message: '',
        pull_request_url: '',
      },
    });
    doPostPullRequest.mockResolvedValue({
      $status: 'failed',
      kind: 'api',
      error: new BaseResponseError({
        code: 403,
        status: 'failed',
        error: 'Your GitHub account must be able to push to this repository.',
        reason: 'repository_push_required',
      }),
    });
    render(<BuildLocation applicationId="145" />);

    await act(async () => {
      fireEvent.click(
        screen.getByRole('button', { name: `${NS}.workflow.addByPullRequest` }),
      );
      await Promise.resolve();
    });

    expect(
      screen.getByText(
        'Your GitHub account must be able to push to this repository.',
      ),
    ).toBeTruthy();
    expect(
      screen.getByText(`${NS}.refusal.repository_push_required`),
    ).toBeTruthy();
  });

  it('names who confirmed admin rights on the repository', () => {
    settings = answer({
      build_on: 'github_actions',
      admin_confirmed_by: 'acme-admin',
      admin_confirmed_at: '2026-12-02T10:59:00Z',
    });
    render(<BuildLocation applicationId="145" />);

    expect(
      screen.getByText(new RegExp(`${NS}\\.adminConfirmed .*acme-admin`)),
    ).toBeTruthy();
  });

  it('moves the choice with the arrow keys', () => {
    render(<BuildLocation applicationId="145" />);
    const server = radio(`${NS}.options.server.title`);
    expect(server.tabIndex).toBe(0);
    expect(radio(`${NS}.options.githubActions.title`).tabIndex).toBe(-1);

    fireEvent.keyDown(server, { key: 'ArrowRight' });

    expect(
      radio(`${NS}.options.githubActions.title`).getAttribute('aria-checked'),
    ).toBe('true');
    expect(document.activeElement).toBe(
      radio(`${NS}.options.githubActions.title`),
    );
  });
});
