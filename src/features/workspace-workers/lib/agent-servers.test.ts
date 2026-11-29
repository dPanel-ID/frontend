import { describe, expect, it } from 'vitest';

import {
  agentOlderThan,
  parseSlots,
  toAgentServerOption,
  toServerInstallTicket,
} from './agent-servers';

const now = new Date('2026-11-29T10:00:00Z').getTime();

describe('toAgentServerOption', () => {
  it('offers a server whose agent reports and is new enough', () => {
    expect(
      toAgentServerOption(
        {
          id: 12,
          hostname: 'office',
          address: '192.0.2.10',
          agent_version: 'v0.1.33',
          agent: { last_seen_at: '2026-11-29T09:59:30Z' },
        },
        now,
      ),
    ).toEqual({
      id: '12',
      hostname: 'office',
      address: '192.0.2.10',
      agent: 'online',
    });
  });

  it('says why a server cannot take the install', () => {
    const base = { id: 1, hostname: 'h' };
    expect(toAgentServerOption(base, now)?.agent).toBe('none');
    expect(
      toAgentServerOption(
        {
          ...base,
          agent: { reporting: 'never', last_seen_at: '2026-11-29T09:59:00Z' },
        },
        now,
      )?.agent,
    ).toBe('none');
    expect(
      toAgentServerOption(
        { ...base, agent: { last_seen_at: '2026-11-29T09:00:00Z' } },
        now,
      )?.agent,
    ).toBe('quiet');
    expect(
      toAgentServerOption(
        {
          ...base,
          agent_version: 'v0.1.32',
          agent: { last_seen_at: '2026-11-29T09:59:00Z' },
        },
        now,
      )?.agent,
    ).toBe('old');
  });

  it('skips a server without an ID', () => {
    expect(toAgentServerOption({ hostname: 'x' }, now)).toBeNull();
  });
});

describe('agentOlderThan', () => {
  it('compares release tags', () => {
    expect(agentOlderThan('v0.1.32', 'v0.1.33')).toBe(true);
    expect(agentOlderThan('v0.1.33', 'v0.1.33')).toBe(false);
    expect(agentOlderThan('v0.2.0', 'v0.1.33')).toBe(false);
    expect(agentOlderThan('dev-build', 'v0.1.33')).toBe(true);
  });
});

describe('toServerInstallTicket', () => {
  it('has no command, only the expiry', () => {
    expect(
      toServerInstallTicket({
        state: 'started',
        expires_at: '2026-11-29T12:00:00Z',
      }),
    ).toEqual({
      command: '',
      rootCommand: '',
      wgetCommand: '',
      expiresAt: new Date('2026-11-29T12:00:00Z'),
    });
    expect(toServerInstallTicket(undefined).expiresAt).toBeNull();
  });
});

describe('parseSlots', () => {
  it('reads 1 to 16, empty as the default, anything else as wrong', () => {
    expect(parseSlots('')).toBeUndefined();
    expect(parseSlots(' 4 ')).toBe(4);
    expect(parseSlots('16')).toBe(16);
    expect(parseSlots('0')).toBeNull();
    expect(parseSlots('17')).toBeNull();
    expect(parseSlots('2.5')).toBeNull();
    expect(parseSlots('two')).toBeNull();
  });
});
