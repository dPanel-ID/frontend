// @vitest-environment jsdom

import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react/dist/@testing-library/react.pure.esm.js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { ChatAction, ChatEntry } from '../rules/types';

import ChatBody from './ChatBody';

vi.mock('@/services/i18n', () => ({
  useDevetekTranslations: () => (key: string) => key,
}));

type ChatState = {
  entries: ChatEntry[];
  conversationId: string | null;
  isLoadingHistory: boolean;
  isSending: boolean;
  send: ReturnType<typeof vi.fn>;
  retry: ReturnType<typeof vi.fn>;
  decide: ReturnType<typeof vi.fn>;
  startNewConversation: ReturnType<typeof vi.fn>;
};

const chat = vi.hoisted(() => ({ current: null as unknown as ChatState }));

vi.mock('../usecase/useAssistantChat', () => ({
  default: () => chat.current,
}));

const action = (id: string, status: ChatAction['status']): ChatAction => ({
  id,
  tool: 'servers.forget',
  summary: `Permanently remove the record of server ${id}`,
  status,
});

const answer = (actions: ChatAction[]): ChatEntry => ({
  id: 'assistant-1',
  role: 'assistant',
  content: 'Waiting for your approval on these changes.',
  tools: [],
  status: 'done',
  actions,
});

const QUESTION: ChatEntry = {
  id: 'user-1',
  role: 'user',
  content: 'Remove my stopped servers',
  tools: [],
  status: 'done',
};

/** Gives the jsdom scroll container real-looking scroll metrics. */
function fakeScroll(container: HTMLElement) {
  const metrics = { scrollHeight: 1000, scrollTop: 0, clientHeight: 400 };
  const setTop = vi.fn((value: number) => {
    metrics.scrollTop = Math.max(
      0,
      Math.min(value, metrics.scrollHeight - metrics.clientHeight),
    );
  });
  Object.defineProperty(container, 'scrollHeight', {
    configurable: true,
    get: () => metrics.scrollHeight,
  });
  Object.defineProperty(container, 'clientHeight', {
    configurable: true,
    get: () => metrics.clientHeight,
  });
  Object.defineProperty(container, 'scrollTop', {
    configurable: true,
    get: () => metrics.scrollTop,
    set: setTop,
  });
  return { metrics, setTop };
}

function setEntries(entries: ChatEntry[]) {
  chat.current = { ...chat.current, entries };
}

/** Renders the chat, scrolls it to `scrollTop`, and returns the handles. */
function renderChat(entries: ChatEntry[], scrollTop: number) {
  setEntries(entries);
  const view = render(<ChatBody />);
  const container = screen.getByTestId('ai-assistant-scroll');
  const scroll = fakeScroll(container);
  // The reader scrolls to where they want to be.
  scroll.metrics.scrollTop = scrollTop;
  fireEvent.scroll(container);
  scroll.setTop.mockClear();
  return { ...view, container, ...scroll };
}

describe('ChatBody scrolling', () => {
  const scrollIntoView = vi.fn();

  beforeEach(() => {
    chat.current = {
      entries: [],
      conversationId: 'aic_00000000000000000000',
      isLoadingHistory: false,
      isSending: false,
      send: vi.fn().mockResolvedValue(true),
      retry: vi.fn().mockResolvedValue(true),
      decide: vi.fn().mockResolvedValue(undefined),
      startNewConversation: vi.fn(),
    };
    scrollIntoView.mockClear();
    Element.prototype.scrollIntoView = scrollIntoView;
    // jsdom has no scrollTo; route it through scrollTop so it is observed.
    Element.prototype.scrollTo = function scrollTo(
      this: Element,
      options?: ScrollToOptions | number,
    ) {
      if (typeof options === 'object' && options.top !== undefined)
        this.scrollTop = options.top;
    };
  });

  afterEach(cleanup);

  it.each([
    ['scrolled up', 200],
    ['at the bottom', 600],
  ])('keeps the position when a card is approved while %s', (_, scrollTop) => {
    const { rerender, metrics, setTop } = renderChat(
      [QUESTION, answer([action('361', 'pending'), action('362', 'pending')])],
      scrollTop,
    );

    const [approveFirst] = screen.getAllByText(
      'sidepanel.aiAssistant.action.approve',
    );
    if (!approveFirst) throw new Error('no Approve button');
    fireEvent.click(approveFirst);
    expect(chat.current.decide).toHaveBeenCalledTimes(1);

    // The card starts deciding and the assistant's report appears below.
    metrics.scrollHeight = 1100;
    setEntries([
      QUESTION,
      answer([action('361', 'deciding'), action('362', 'pending')]),
      {
        id: 'assistant-2',
        role: 'assistant',
        content: '',
        tools: [],
        status: 'pending',
      },
    ]);
    rerender(<ChatBody />);

    // The report arrives and the card settles.
    metrics.scrollHeight = 1300;
    setEntries([
      QUESTION,
      answer([action('361', 'executed'), action('362', 'pending')]),
      {
        id: 'assistant-2',
        role: 'assistant',
        content: 'Server 361 was removed.',
        tools: [],
        status: 'done',
      },
    ]);
    rerender(<ChatBody />);

    expect(setTop).not.toHaveBeenCalled();
    expect(metrics.scrollTop).toBe(scrollTop);
    expect(scrollIntoView).not.toHaveBeenCalled();
  });

  it('keeps the position when a card changes status on its own', () => {
    const { rerender, setTop } = renderChat(
      [QUESTION, answer([action('361', 'pending')])],
      600,
    );

    setEntries([QUESTION, answer([action('361', 'running')])]);
    rerender(<ChatBody />);

    expect(setTop).not.toHaveBeenCalled();
  });

  it('follows a new answer when the reader is at the bottom', () => {
    const { rerender, metrics } = renderChat([QUESTION], 600);

    metrics.scrollHeight = 1200;
    setEntries([QUESTION, answer([])]);
    rerender(<ChatBody />);

    expect(metrics.scrollTop).toBe(800);
  });

  it('leaves a reader who scrolled up alone and offers a jump to the latest', () => {
    const { rerender, metrics, setTop } = renderChat([QUESTION], 200);

    metrics.scrollHeight = 1200;
    setEntries([QUESTION, answer([])]);
    rerender(<ChatBody />);

    expect(setTop).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText('sidepanel.aiAssistant.jumpToLatest'));
    expect(metrics.scrollTop).toBe(800);
  });

  it('scrolls to the bottom when the reader sends a message', async () => {
    const { rerender, container, metrics } = renderChat(
      [QUESTION, answer([])],
      100,
    );

    const input = screen.getByLabelText('sidepanel.aiAssistant.inputLabel');
    fireEvent.change(input, { target: { value: 'And the domains?' } });
    await act(() => {
      fireEvent.keyDown(input, { key: 'Enter' });
      return Promise.resolve();
    });
    expect(chat.current.send).toHaveBeenCalledWith('And the domains?');

    metrics.scrollHeight = 1200;
    setEntries([
      QUESTION,
      answer([]),
      { ...QUESTION, id: 'user-2', content: 'And the domains?' },
    ]);
    rerender(<ChatBody />);

    expect(container.scrollTop).toBe(800);
  });
});
