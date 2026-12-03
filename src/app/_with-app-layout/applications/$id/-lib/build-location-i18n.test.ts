import { describe, expect, it } from 'vitest';

import en from '@/services/i18n/config/dict-en.json';
import id from '@/services/i18n/config/dict-id.json';

import {
  REMOTE_BUILD_HANDOFF_TONE,
  REMOTE_BUILD_STATUS_TONE,
} from '@/entities/remote-build/lib/view';
import {
  REMOTE_BUILD_ERROR_CODES,
  REMOTE_INSTALL_ERROR_CODES,
} from '@/entities/remote-build/rules';

import {
  BUILD_REFUSAL_REASONS,
  WORKFLOW_STATES,
} from '../-rules/build-location';

type Tree = { [key: string]: string | Tree };

function keys(tree: Tree, prefix = ''): string[] {
  return Object.entries(tree).flatMap(([key, value]) =>
    typeof value === 'string'
      ? [`${prefix}${key}`]
      : keys(value, `${prefix}${key}.`),
  );
}

const section = (dict: unknown, name: string) =>
  (dict as { page: { applicationDetail: Record<string, Tree> } }).page
    .applicationDetail[name] as Tree;

const details = (dict: unknown) =>
  section(dict, 'releases').buildDetails as Tree;

describe('build location strings', () => {
  it.each(['buildLocation', 'remoteBuilds'])(
    'has the same %s keys in English and Indonesian',
    (name) => {
      const english = keys(section(en, name)).sort();
      expect(english.length).toBeGreaterThan(0);
      expect(keys(section(id, name)).sort()).toEqual(english);
    },
  );

  it('names every workflow state, build status and handoff', () => {
    for (const dict of [en, id]) {
      const all = new Set([
        ...keys(section(dict, 'buildLocation')),
        ...keys(section(dict, 'remoteBuilds')),
      ]);
      for (const state of WORKFLOW_STATES) {
        expect(all).toContain(`workflow.state.${state}`);
        expect(all).toContain(`workflow.stateHint.${state}`);
      }
      for (const status of Object.keys(REMOTE_BUILD_STATUS_TONE)) {
        expect(all).toContain(`status.${status}`);
      }
      for (const handoff of Object.keys(REMOTE_BUILD_HANDOFF_TONE)) {
        expect(all).toContain(`handoff.${handoff}`);
      }
      for (const reason of BUILD_REFUSAL_REASONS) {
        expect(all).toContain(`refusal.${reason}`);
      }
      for (const code of REMOTE_BUILD_ERROR_CODES) {
        // A replaced build is named by its status instead.
        if (code !== 'superseded') expect(all).toContain(`errorHint.${code}`);
      }
      for (const code of REMOTE_INSTALL_ERROR_CODES) {
        expect(all).toContain(`installHint.${code}`);
      }
      for (const key of [
        'deploys.deployment',
        'deploys.deploymentUnknown',
        'deploys.reused',
        'output.label',
        'output.inRelease',
        'output.deleted',
        'githubTime',
        'duration.minutes',
        'duration.seconds',
      ]) {
        expect(all).toContain(key);
      }
      for (const buildOn of ['server', 'github_actions']) {
        expect(all).toContain(`save.saved.${buildOn}`);
      }
    }
  });

  it('has the same build details keys in English and Indonesian', () => {
    const english = keys(details(en)).sort();
    expect(english.length).toBeGreaterThan(0);
    expect(keys(details(id)).sort()).toEqual(english);

    for (const dict of [en, id]) {
      const releases = section(dict, 'releases');
      for (const place of ['server', 'github_actions']) {
        expect(keys(releases)).toContain(`builtOn.${place}`);
        expect(keys(releases)).toContain(`storageNote.${place}`);
      }
      expect(keys(releases)).toContain('fellBack');
    }
  });

  it('never names a language or framework', () => {
    const text = JSON.stringify([
      section(en, 'buildLocation'),
      section(id, 'buildLocation'),
      section(en, 'remoteBuilds'),
      section(id, 'remoteBuilds'),
      details(en),
      details(id),
      section(en, 'releases').storageNote,
      section(id, 'releases').storageNote,
      section(en, 'releases').builtOn,
      section(id, 'releases').builtOn,
    ]);
    expect(text).not.toMatch(
      /\b(node|npm|php|python|ruby|golang|java|laravel|wordpress|react|next\.js|django|rails)\b/i,
    );
  });
});
