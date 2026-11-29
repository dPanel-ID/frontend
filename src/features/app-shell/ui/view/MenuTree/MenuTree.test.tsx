// @vitest-environment jsdom

import type { ReactNode } from 'react';

import {
  cleanup,
  render,
  screen,
} from '@testing-library/react/dist/@testing-library/react.pure.esm.js';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { MENUS } from '../../../config/menus';

import MenuTree from '.';

const location = vi.hoisted(() => ({ pathname: '/dashboard' }));

vi.mock('@tanstack/react-router', () => ({
  useLocation: () => location,
  Link: (props: {
    to: string;
    children: ReactNode;
    className?: string;
    'aria-current'?: 'page';
    'aria-label'?: string;
  }) => (
    <a
      href={props.to}
      className={props.className}
      aria-current={props['aria-current']}
      aria-label={props['aria-label']}
    >
      {props.children}
    </a>
  ),
}));

const DICT: Record<string, string> = {
  'sidebar.assistant': 'Assistant',
  'sidebar.assistantChat': 'Chat',
};

vi.mock('@/services/i18n', () => ({
  useDevetekTranslations: () => (key: string) => DICT[key] ?? key,
}));

afterEach(() => {
  cleanup();
  location.pathname = '/dashboard';
});

describe('sidebar menus', () => {
  it('lists an Assistant section with one Chat item, right below Backend', () => {
    const keys = MENUS.map((group) => group.i18nKey);
    expect(keys.indexOf('sidebar.assistant')).toBe(
      keys.indexOf('sidebar.backend') + 1,
    );

    const assistant = MENUS.find(
      (group) => group.i18nKey === 'sidebar.assistant',
    );
    expect(assistant?.children).toEqual([
      expect.objectContaining({
        id: 'assistant',
        i18nKey: 'sidebar.assistantChat',
        url: '/assistant',
      }),
    ]);
  });
});

describe('MenuTree assistant item', () => {
  it('shows the section and marks Chat as the current page on /assistant', () => {
    location.pathname = '/assistant';
    render(<MenuTree collapsed={false} />);

    expect(screen.getByText('Assistant')).toBeTruthy();
    const link = screen.getByRole('link', { name: 'Chat' });
    expect(link.getAttribute('href')).toBe('/assistant');
    expect(link.getAttribute('aria-current')).toBe('page');
  });

  it('names the icon-only link and marks it current when collapsed', () => {
    location.pathname = '/assistant';
    render(<MenuTree collapsed />);

    expect(screen.queryByText('Assistant')).toBeNull();
    const link = screen.getByRole('link', { name: 'Chat' });
    expect(link.getAttribute('aria-current')).toBe('page');
  });

  it('is not current on another page', () => {
    location.pathname = '/servers';
    render(<MenuTree collapsed />);

    const link = screen.getByRole('link', { name: 'Chat' });
    expect(link.getAttribute('aria-current')).toBeNull();
  });
});
