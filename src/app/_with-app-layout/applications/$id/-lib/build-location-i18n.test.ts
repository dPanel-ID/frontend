import { describe, expect, it } from 'vitest';

import en from '@/services/i18n/config/dict-en.json';
import id from '@/services/i18n/config/dict-id.json';

import {
  BUILD_REFUSAL_REASONS,
  REMOTE_BUILD_ERROR_CODES,
  WORKFLOW_STATES,
} from '../-rules/build-location';

import {
  REMOTE_BUILD_HANDOFF_TONE,
  REMOTE_BUILD_STATUS_TONE,
} from './build-location';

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
      for (const key of [
        'deploys.title',
        'deploys.deployment',
        'deploys.server',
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

  it('never names a language or framework', () => {
    const text = JSON.stringify([
      section(en, 'buildLocation'),
      section(id, 'buildLocation'),
      section(en, 'remoteBuilds'),
      section(id, 'remoteBuilds'),
    ]);
    expect(text).not.toMatch(
      /\b(node|npm|php|python|ruby|golang|java|laravel|wordpress|react|next\.js|django|rails)\b/i,
    );
  });
});
