// @vitest-environment jsdom

import {
  cleanup,
  render,
  screen,
} from '@testing-library/react/dist/@testing-library/react.pure.esm.js';
import { afterEach, describe, expect, it, vi } from 'vitest';

import DeploymentsTab from '../tabs/DeploymentsTab';

import ArtifactCard from './_presentation/ArtifactCard';
import ReleasesSection from './_presentation/ReleasesSection';

vi.mock('@/services/i18n', () => ({
  useDevetekTranslations:
    (namespace?: string) => (key: string, values?: Record<string, unknown>) =>
      `${namespace ? `${namespace}.` : ''}${key}${values ? ` ${JSON.stringify(values)}` : ''}`,
  useDevetekLocale: () => 'en',
}));

vi.mock('.', () => ({ default: () => <div data-testid="releases" /> }));

const NS = 'page.applicationDetail.releases';

afterEach(() => {
  cleanup();
});

function section(storageNote?: 'server' | 'github_actions') {
  render(
    <ReleasesSection
      activeTab="builds"
      onSelectTab={() => undefined}
      ctaNewOnClick={() => undefined}
      storageNote={storageNote}
    >
      <p>list</p>
    </ReleasesSection>,
  );
}

describe('the builds note', () => {
  it('says builds are not shared when servers build them', () => {
    section('server');
    expect(screen.getByText(`${NS}.storageNote.server`)).toBeTruthy();
    expect(screen.queryByText(`${NS}.storageNote.github_actions`)).toBeNull();
  });

  it('says one build per platform is shared when GitHub builds them', () => {
    section('github_actions');
    expect(screen.getByText(`${NS}.storageNote.github_actions`)).toBeTruthy();
    expect(screen.queryByText(`${NS}.storageNote.server`)).toBeNull();
  });

  it('says nothing while where builds run is not known', () => {
    section(undefined);
    expect(screen.queryByText(/storageNote/)).toBeNull();
  });
});

const artifact = {
  id: '812',
  state: { status: 'ready', message: '' },
  executor: { userName: 'Dina' },
  pointerIds: { application: '145', machine: '88' },
  commitMetadata: {
    head: 'db951b0d96b1f8ad5dfa18901f4e63f81ce52c44',
    fromBranch: 'main',
    title: 'Add order history page',
    description: '',
  },
  configSnapshot: {
    lifecycle: {
      setup: { languages: [] },
      build: { steps: [] },
      run: { port: 3000, command: '' },
    },
  },
  timestamp: {
    created: new Date('2026-12-02T11:00:00Z'),
    updated: new Date('2026-12-02T11:02:00Z'),
    buildTimeInSeconds: 120,
  },
} as never;

describe('a build in the list', () => {
  it('names where it ran, the same way for both places', () => {
    render(
      <ArtifactCard
        data={artifact}
        buildPlace={{ place: 'github_actions', fellBack: false }}
      />,
    );
    expect(screen.getByText(`${NS}.builtOn.github_actions`)).toBeTruthy();
    expect(screen.queryByText(`${NS}.fellBack`)).toBeNull();
    cleanup();

    render(
      <ArtifactCard
        data={artifact}
        buildPlace={{ place: 'server', fellBack: false }}
      />,
    );
    expect(screen.getByText(`${NS}.builtOn.server`)).toBeTruthy();
  });

  it('hints when a deploy built on the server instead', () => {
    render(
      <ArtifactCard
        data={artifact}
        buildPlace={{ place: 'github_actions', fellBack: true }}
      />,
    );
    expect(screen.getByText(`${NS}.fellBack`)).toBeTruthy();
  });

  it('shows no place while it is not known', () => {
    render(<ArtifactCard data={artifact} buildPlace={null} />);
    expect(screen.queryByText(/builtOn\./)).toBeNull();
  });
});

describe('the Deployments tab', () => {
  it('has no separate card for builds on GitHub Actions', () => {
    render(<DeploymentsTab />);
    expect(screen.getByTestId('releases')).toBeTruthy();
    expect(
      screen.queryByText('page.applicationDetail.remoteBuilds.title'),
    ).toBeNull();
    expect(screen.queryByRole('list')).toBeNull();
  });
});
