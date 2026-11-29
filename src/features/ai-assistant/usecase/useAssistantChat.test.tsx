// @vitest-environment jsdom

import {
  act,
  renderHook,
  waitFor,
} from '@testing-library/react/dist/@testing-library/react.pure.esm.js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiAi } from '@/shared/api';

import useAssistantChat from './useAssistantChat';

vi.mock('@/services/i18n', () => ({
  useDevetekTranslations: () => (key: string) => key,
}));

vi.mock('@/shared/api', () => ({
  ApiAi: {
    Chat: { doPost: vi.fn(), Approval: { doPost: vi.fn() } },
    Conversations: { $Id: { fetchGet: vi.fn() } },
    Turns: { $Id: { fetchGet: vi.fn() } },
  },
}));

const STORED = 'aic_aaaaaaaaaaaaaaaaaaaa';
const REQUESTED = 'aic_bbbbbbbbbbbbbbbbbbbb';
const CREATED = 'aic_cccccccccccccccccccc';

const fetchConversation = vi.mocked(ApiAi.Conversations.$Id.fetchGet);
const sendChat = vi.mocked(ApiAi.Chat.doPost);
const fetchTurn = vi.mocked(ApiAi.Turns.$Id.fetchGet);

const conversation = (id: string, content: string) =>
  ({
    $status: 'success',
    id,
    messages: [{ id: 'm1', role: 'user', content }],
  }) as unknown as Awaited<ReturnType<typeof fetchConversation>>;

beforeEach(() => {
  localStorage.setItem('dpanel.ai.conversation.personal', STORED);
});

afterEach(() => {
  localStorage.clear();
  vi.clearAllMocks();
});

describe('useAssistantChat options', () => {
  it('resumes the stored conversation when none is requested (drawer)', async () => {
    fetchConversation.mockResolvedValue(conversation(STORED, 'stored'));
    const { result } = renderHook(() => useAssistantChat());

    await waitFor(() => expect(result.current.isLoadingHistory).toBe(false));
    expect(fetchConversation).toHaveBeenCalledWith({ conversationId: STORED });
    expect(result.current.conversationId).toBe(STORED);
  });

  it('opens the requested conversation instead (full page)', async () => {
    fetchConversation.mockResolvedValue(conversation(REQUESTED, 'asked'));
    const { result } = renderHook(() =>
      useAssistantChat({ conversationId: REQUESTED }),
    );

    await waitFor(() => expect(result.current.isLoadingHistory).toBe(false));
    expect(fetchConversation).toHaveBeenCalledWith({
      conversationId: REQUESTED,
    });
    expect(result.current.entries[0]?.content).toBe('asked');
    // The drawer then resumes the conversation the page last had open.
    expect(localStorage.getItem('dpanel.ai.conversation.personal')).toBe(
      REQUESTED,
    );
  });

  it('starts empty for null and reports the conversation a send creates', async () => {
    sendChat.mockResolvedValue({
      $status: 'success',
      turn_id: 'turn-1',
      conversation_id: CREATED,
    });
    fetchTurn.mockResolvedValue({
      $status: 'success',
      status: 'completed',
      result: { message: 'Two servers are stopped.' },
    } as Awaited<ReturnType<typeof fetchTurn>>);
    const onConversationChange = vi.fn();
    const onTurnSettled = vi.fn();

    const { result } = renderHook(() =>
      useAssistantChat({
        conversationId: null,
        onConversationChange,
        onTurnSettled,
      }),
    );
    expect(fetchConversation).not.toHaveBeenCalled();
    expect(result.current.isLoadingHistory).toBe(false);

    await act(async () => {
      await result.current.send('Which servers are stopped?');
    });

    expect(onConversationChange).toHaveBeenCalledExactlyOnceWith(CREATED);
    expect(onTurnSettled).toHaveBeenCalledTimes(1);
    expect(result.current.entries.at(-1)?.content).toBe(
      'Two servers are stopped.',
    );
  });

  it('flags a requested conversation that cannot be opened', async () => {
    fetchConversation.mockResolvedValue({
      $status: 'failed',
      error: new Error('not found'),
    } as unknown as Awaited<ReturnType<typeof fetchConversation>>);
    const { result } = renderHook(() =>
      useAssistantChat({ conversationId: REQUESTED }),
    );

    await waitFor(() =>
      expect(result.current.isMissingConversation).toBe(true),
    );
    expect(result.current.entries).toEqual([]);
  });

  it('ignores a requested value that is not a conversation ID', () => {
    const { result } = renderHook(() =>
      useAssistantChat({ conversationId: 'not-an-id' }),
    );
    expect(fetchConversation).not.toHaveBeenCalled();
    expect(result.current.isLoadingHistory).toBe(false);
  });
});
