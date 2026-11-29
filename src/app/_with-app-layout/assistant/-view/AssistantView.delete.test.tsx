// @vitest-environment jsdom

import { useState } from 'react';
import type { ReactNode } from 'react';

import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react/dist/@testing-library/react.pure.esm.js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { DialogController } from '@/services/dialog';

import { BaseResponseError } from '@/shared/libs/api-client/lib/error';
import { EventsProvider } from '@/shared/libs/events';

import AssistantView from '.';

const A = 'aic_aaaaaaaaaaaaaaaaaaaa';
const B = 'aic_bbbbbbbbbbbbbbbbbbbb';

const mocks = vi.hoisted(() => ({
  doDelete: vi.fn(),
  refetch: vi.fn(),
  toast: vi.fn(),
  forget: vi.fn(),
  conversations: [] as Array<{ id: string; title: string; updated_at: string }>,
}));

vi.mock('@/services/i18n', () => ({
  useDevetekTranslations:
    (namespace?: string) => (key: string, values?: Record<string, unknown>) =>
      `${namespace ? `${namespace}.` : ''}${key}${values ? JSON.stringify(values) : ''}`,
  useDevetekLocale: () => 'en',
}));

vi.mock('@/services/toaster', () => ({
  useToaster: () => [mocks.toast],
}));

vi.mock('@/features/ai-assistant', () => ({
  forgetStoredConversation: mocks.forget,
}));

vi.mock('@/shared/api', () => ({
  ApiAi: {
    Conversations: {
      useGet: () => [
        Object.assign([...mocks.conversations], { $status: 'success' }),
        mocks.refetch,
      ],
      $Id: { Delete: { doDelete: mocks.doDelete } },
    },
  },
}));

vi.mock('./ConversationPane', () => ({ default: () => null }));
vi.mock('./Header', () => ({ default: () => null }));

// The menu as plain elements: always open, a disabled item ignores selects.
vi.mock('@/shared/presentation/atoms/DropdownMenu', () => ({
  DropdownMenu: (props: { children: ReactNode }) => <div>{props.children}</div>,
  DropdownMenuTrigger: (props: { children: ReactNode }) => (
    <>{props.children}</>
  ),
  DropdownMenuContent: (props: { children: ReactNode }) => (
    <div role="menu">{props.children}</div>
  ),
  DropdownMenuItem: (props: {
    children: ReactNode;
    disabled?: boolean;
    onSelect?: () => void;
  }) => (
    <div
      role="menuitem"
      aria-disabled={props.disabled ? 'true' : undefined}
      onClick={props.disabled ? undefined : props.onSelect}
    >
      {props.children}
    </div>
  ),
}));

const navigations: Array<{ id: string | null; replace: boolean }> = [];

function Page(props: { initial: string | null }) {
  const [urlId, setUrlId] = useState(props.initial);
  return (
    <EventsProvider>
      <DialogController />
      <span data-testid="url">{urlId ?? 'none'}</span>
      <AssistantView
        urlConversationId={urlId}
        navigate={(id, options) => {
          navigations.push({ id, replace: options.replace });
          setUrlId(id);
        }}
      />
    </EventsProvider>
  );
}

const rowTitles = () =>
  screen
    .queryAllByTestId('assistant-history-item')
    .map((row) => row.querySelector('span')?.textContent);

async function deleteViaMenu(title: string) {
  fireEvent.click(
    screen.getByRole('button', {
      name: `page.assistant.history.moreActions{"title":"${title}"}`,
    }),
  );
  const row = screen
    .getAllByTestId('assistant-history-item')
    .find((item) => item.getAttribute('title') === title)!;
  const menu = within(row.parentElement!).getByRole('menuitem');
  fireEvent.click(menu);

  const dialog = await screen.findByRole('dialog');
  const confirm = within(dialog).getByRole('button', {
    name: 'page.assistant.history.delete.confirm',
  });
  fireEvent.click(confirm);
  // Let the delete request and the dialog's close settle.
  await act(() => Promise.resolve());
  return dialog;
}

function apiFailure(code: number, error: string) {
  return {
    $status: 'failed',
    kind: 'api',
    error: new BaseResponseError({ code, status: 'failed', error, data: null }),
  };
}

beforeEach(() => {
  navigations.length = 0;
  mocks.conversations = [
    { id: A, title: 'Restart nginx', updated_at: '2026-11-29T10:00:00Z' },
    { id: B, title: 'Check disk usage', updated_at: '2026-11-29T09:00:00Z' },
  ];
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('deleting a conversation from the history', () => {
  it('gives each row a "more" button named after its title', () => {
    render(<Page initial={null} />);
    const button = screen.getByRole('button', {
      name: 'page.assistant.history.moreActions{"title":"Restart nginx"}',
    });
    expect(button.getAttribute('title')).toBe(
      'page.assistant.history.moreActions{"title":"Restart nginx"}',
    );
    expect(screen.getAllByRole('menuitem')[0]?.textContent).toBe(
      'page.assistant.history.delete.menuItem',
    );
  });

  it('confirms with "Delete conversation" and "Cancel", naming the title', async () => {
    render(<Page initial={null} />);
    fireEvent.click(screen.getAllByRole('menuitem')[1]!);

    const dialog = await screen.findByRole('dialog');
    expect(dialog.textContent).toContain('"title":"Check disk usage"');
    const labels = within(dialog)
      .getAllByRole('button')
      .map((button) => button.textContent)
      .filter(Boolean);
    expect(labels).toEqual([
      'page.assistant.history.delete.confirm',
      'page.assistant.history.delete.cancel',
    ]);
    expect(mocks.doDelete).not.toHaveBeenCalled();
  });

  it('removes the row after a successful delete and keeps the open chat', async () => {
    mocks.doDelete.mockResolvedValue({
      $status: 'success',
      id: B,
      deleted: true,
    });
    render(<Page initial={A} />);

    await deleteViaMenu('Check disk usage');

    expect(mocks.doDelete).toHaveBeenCalledWith({ conversationId: B });
    expect(rowTitles()).toEqual(['Restart nginx']);
    expect(mocks.toast).toHaveBeenCalledWith(
      expect.objectContaining({ variant: 'success' }),
    );
    expect(mocks.forget).toHaveBeenCalledWith(B);
    expect(screen.getByTestId('url').textContent).toBe(A);
    expect(navigations).toEqual([]);
  });

  it('clears ?c= when the open conversation is deleted', async () => {
    mocks.doDelete.mockResolvedValue({
      $status: 'success',
      id: A,
      deleted: true,
    });
    render(<Page initial={A} />);

    await deleteViaMenu('Restart nginx');

    expect(screen.getByTestId('url').textContent).toBe('none');
    expect(navigations).toEqual([{ id: null, replace: true }]);
    expect(rowTitles()).toEqual(['Check disk usage']);
  });

  it('keeps the row and shows the message while a turn is still running', async () => {
    const message =
      'This conversation is still working. Try again when it finishes.';
    mocks.doDelete.mockResolvedValue(apiFailure(409, message));
    render(<Page initial={A} />);

    await deleteViaMenu('Restart nginx');

    expect(rowTitles()).toEqual(['Restart nginx', 'Check disk usage']);
    expect(mocks.toast).toHaveBeenCalledWith(
      expect.objectContaining({ message }),
    );
    expect(screen.getByTestId('url').textContent).toBe(A);
  });

  it('drops a row that is already gone and says so', async () => {
    mocks.doDelete.mockResolvedValue(apiFailure(404, 'not found'));
    render(<Page initial={null} />);

    await deleteViaMenu('Check disk usage');

    expect(rowTitles()).toEqual(['Restart nginx']);
    expect(mocks.toast).toHaveBeenCalledWith(
      expect.objectContaining({ variant: 'info' }),
    );
  });
});
