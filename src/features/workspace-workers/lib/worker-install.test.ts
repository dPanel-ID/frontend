import { describe, expect, it } from 'vitest';

import {
  msUntilExpiry,
  toWorkerInstallTicket,
  workerInstallProgress,
} from './worker-install';

describe('toWorkerInstallTicket', () => {
  it('keeps the three commands and the expiry', () => {
    expect(
      toWorkerInstallTicket({
        command: ' curl -fsSL x | sudo bash -s -- --code dwe_a ',
        root_command: 'curl -fsSL x | bash -s -- --code dwe_a',
        wget_command: 'wget -qO- x | bash -s -- --code dwe_a',
        expires_at: '2026-11-28T12:00:00Z',
      }),
    ).toEqual({
      command: 'curl -fsSL x | sudo bash -s -- --code dwe_a',
      rootCommand: 'curl -fsSL x | bash -s -- --code dwe_a',
      wgetCommand: 'wget -qO- x | bash -s -- --code dwe_a',
      expiresAt: new Date('2026-11-28T12:00:00Z'),
    });
  });

  it('is null without a command', () => {
    expect(toWorkerInstallTicket(undefined)).toBeNull();
    expect(toWorkerInstallTicket({ command: ' ' })).toBeNull();
  });

  it('drops an unreadable expiry', () => {
    expect(
      toWorkerInstallTicket({ command: 'c', expires_at: 'soon' })?.expiresAt,
    ).toBeNull();
  });
});

describe('workerInstallProgress', () => {
  it('follows the install step by step', () => {
    expect(workerInstallProgress(undefined, false).phase).toBe('waiting');
    expect(
      workerInstallProgress(
        { script_downloaded_at: '2026-11-28T10:00:00Z' },
        false,
      ).phase,
    ).toBe('started');
    expect(
      workerInstallProgress({ redeemed_at: '2026-11-28T10:01:00Z' }, false)
        .phase,
    ).toBe('installing');
    expect(workerInstallProgress({ connected: true }, true).phase).toBe(
      'ready',
    );
  });

  it('reports why an install stopped', () => {
    expect(
      workerInstallProgress(
        {
          install_reason: 'no_systemd',
          install_reason_text: 'the machine does not run systemd',
        },
        false,
      ),
    ).toEqual({
      phase: 'failed',
      reason: 'no_systemd',
      reasonText: 'the machine does not run systemd',
    });
  });

  it('expires only a code that was not used', () => {
    expect(workerInstallProgress({}, true).phase).toBe('expired');
    expect(
      workerInstallProgress({ redeemed_at: '2026-11-28T10:01:00Z' }, true)
        .phase,
    ).toBe('installing');
  });
});

describe('msUntilExpiry', () => {
  it('never goes below zero', () => {
    expect(msUntilExpiry(null, 0)).toBeNull();
    expect(msUntilExpiry(new Date(1000), 400)).toBe(600);
    expect(msUntilExpiry(new Date(1000), 4000)).toBe(0);
  });
});
