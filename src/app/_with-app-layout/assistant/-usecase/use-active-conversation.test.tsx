// @vitest-environment jsdom

import {
  act,
  renderHook,
} from '@testing-library/react/dist/@testing-library/react.pure.esm.js';
import { describe, expect, it, vi } from 'vitest';

import { resolveChatKey } from '../-lib/chat-key';

import useActiveConversation from './use-active-conversation';

const A = 'aic_aaaaaaaaaaaaaaaaaaaa';
const B = 'aic_bbbbbbbbbbbbbbbbbbbb';

describe('resolveChatKey', () => {
  it('keys a URL conversation by its ID and a new chat by its sequence', () => {
    expect(resolveChatKey(A, null, 0)).toBe(A);
    expect(resolveChatKey(null, null, 0)).toBe('new-0');
    expect(resolveChatKey(null, null, 3)).toBe('new-3');
  });

  it('keeps the key a chat had when it created the URL conversation', () => {
    expect(resolveChatKey(A, { id: A, key: 'new-0' }, 0)).toBe('new-0');
    expect(resolveChatKey(B, { id: A, key: 'new-0' }, 0)).toBe(B);
  });
});

/** Renders the hook over a fake URL that `navigate` really changes. */
function setup(initial: string | null) {
  const history: Array<{ id: string | null; replace: boolean }> = [];
  const navigate = vi.fn((id: string | null, options: { replace: boolean }) => {
    history.push({ id, replace: options.replace });
    view.rerender({ urlId: id });
  });
  const view = renderHook(
    ({ urlId }: { urlId: string | null }) =>
      useActiveConversation(urlId, navigate),
    { initialProps: { urlId: initial } },
  );
  return { view, navigate, history };
}

describe('useActiveConversation', () => {
  it('opens the conversation in the URL', () => {
    const { view } = setup(A);
    expect(view.result.current.conversationId).toBe(A);
    expect(view.result.current.chatKey).toBe(A);
  });

  it('pushes a history entry when a conversation is picked', () => {
    const { view, history } = setup(null);
    act(() => view.result.current.openConversation(B));
    expect(history).toEqual([{ id: B, replace: false }]);
    expect(view.result.current.conversationId).toBe(B);
    expect(view.result.current.chatKey).toBe(B);
  });

  it('does nothing when the open conversation is picked again', () => {
    const { view, navigate } = setup(A);
    act(() => view.result.current.openConversation(A));
    expect(navigate).not.toHaveBeenCalled();
  });

  it('keeps the chat mounted when it creates a conversation', () => {
    const { view, history } = setup(null);
    const before = view.result.current.chatKey;

    act(() => view.result.current.adoptConversation(A));

    expect(history).toEqual([{ id: A, replace: true }]);
    expect(view.result.current.conversationId).toBe(A);
    expect(view.result.current.chatKey).toBe(before);
  });

  it('remounts for a new conversation, even from a new chat', () => {
    const { view, history } = setup(null);
    act(() => view.result.current.adoptConversation(A));
    const adoptedKey = view.result.current.chatKey;

    act(() => view.result.current.startNewConversation());

    expect(history.at(-1)).toEqual({ id: null, replace: false });
    expect(view.result.current.conversationId).toBeNull();
    expect(view.result.current.chatKey).not.toBe(adoptedKey);

    // Already on a new chat: the URL stays put, the chat still resets.
    const emptyKey = view.result.current.chatKey;
    act(() => view.result.current.startNewConversation());
    expect(history.at(-1)).toEqual({ id: null, replace: true });
    expect(view.result.current.chatKey).not.toBe(emptyKey);
  });

  it('follows the back button to a conversation the chat created', () => {
    const { view } = setup(null);
    act(() => view.result.current.adoptConversation(A));
    act(() => view.result.current.openConversation(B));
    expect(view.result.current.chatKey).toBe(B);

    // Back: the URL returns to A, and the chat it was created in mounts.
    view.rerender({ urlId: A });
    expect(view.result.current.conversationId).toBe(A);
    expect(view.result.current.chatKey).not.toBe(B);
  });

  it('ignores a chat that leaves its conversation or repeats it', () => {
    const { view, navigate } = setup(A);
    act(() => view.result.current.adoptConversation(null));
    act(() => view.result.current.adoptConversation(A));
    expect(navigate).not.toHaveBeenCalled();
  });

  it('clears ?c= in place when the open conversation is deleted', () => {
    const { view, history } = setup(A);
    const keyBefore = view.result.current.chatKey;
    act(() => view.result.current.leaveDeletedConversation());
    expect(history).toEqual([{ id: null, replace: true }]);
    expect(view.result.current.conversationId).toBeNull();
    expect(view.result.current.chatKey).not.toBe(keyBefore);
  });
});
