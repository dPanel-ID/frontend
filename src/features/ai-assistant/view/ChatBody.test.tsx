// @vitest-environment jsdom

import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react/dist/@testing-library/react.pure.esm.js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { ChatAction, ChatEntry } from '../rules/types';

import ChatBody from './ChatBody';

vi.mock('@/services/i18n', () => ({
  useDevetekTranslations:
    () => (key: string, params?: Record<string, string | number>) =>
      params ? `${key} ${JSON.stringify(params)}` : key,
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

const SUMMARY = (id: string) => `Permanently remove the record of server ${id}`;

const dock = () => screen.getByTestId('ai-assistant-pending-dock');

const approveButton = (id: string) =>
  within(dock()).getByRole('button', {
    name: `sidepanel.aiAssistant.action.approveNamed ${JSON.stringify({ summary: SUMMARY(id) })}`,
  });

/** One reply that proposes four changes, as the assistant often does. */
const FOUR = ['397', '398', '399', '400'];

const report = (content: string): ChatEntry => ({
  id: 'assistant-2',
  role: 'assistant',
  content,
  tools: [],
  status: content ? 'done' : 'pending',
});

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
  ])(
    'follows to the report when a card is approved while %s',
    (_, scrollTop) => {
      const { rerender, metrics } = renderChat(
        [
          QUESTION,
          answer([action('361', 'pending'), action('362', 'pending')]),
        ],
        scrollTop,
      );

      fireEvent.click(approveButton('361'));
      expect(chat.current.decide).toHaveBeenCalledTimes(1);

      // The card starts deciding and the assistant's report appears below.
      metrics.scrollHeight = 1100;
      setEntries([
        QUESTION,
        answer([action('361', 'deciding'), action('362', 'pending')]),
        report(''),
      ]);
      rerender(<ChatBody />);
      expect(metrics.scrollTop).toBe(700);

      // The report arrives and the card settles.
      metrics.scrollHeight = 1300;
      setEntries([
        QUESTION,
        answer([action('361', 'executed'), action('362', 'pending')]),
        report('Server 361 was removed.'),
      ]);
      rerender(<ChatBody />);

      expect(metrics.scrollTop).toBe(900);
      expect(scrollIntoView).not.toHaveBeenCalled();
    },
  );

  it('stops following a card action once the reader scrolls away', () => {
    const { rerender, container, metrics, setTop } = renderChat(
      [QUESTION, answer([action('361', 'pending')])],
      600,
    );

    fireEvent.click(approveButton('361'));
    metrics.scrollHeight = 1100;
    setEntries([QUESTION, answer([action('361', 'deciding')]), report('')]);
    rerender(<ChatBody />);
    expect(metrics.scrollTop).toBe(700);

    metrics.scrollTop = 100;
    fireEvent.scroll(container);
    setTop.mockClear();

    setEntries([QUESTION, answer([action('361', 'running')]), report('')]);
    rerender(<ChatBody />);
    expect(setTop).not.toHaveBeenCalled();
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

describe('ChatBody pending-approval dock', () => {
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
    Element.prototype.scrollIntoView = vi.fn();
  });

  afterEach(cleanup);

  it('shows pending cards in the dock, not in the transcript', () => {
    renderChat([QUESTION, answer(FOUR.map((id) => action(id, 'pending')))], 0);

    const transcript = screen.getByTestId('ai-assistant-scroll');
    for (const id of FOUR) {
      expect(within(dock()).getByText(SUMMARY(id))).toBeTruthy();
      expect(within(transcript).queryByText(SUMMARY(id))).toBeNull();
    }
    expect(
      within(dock())
        .getByText(
          `sidepanel.aiAssistant.pendingTitle ${JSON.stringify({ count: 4 })}`,
        )
        .getAttribute('aria-live'),
    ).toBe('polite');
    // Every button names the action it decides.
    expect(approveButton('400')).toBeTruthy();
    expect(
      within(dock()).getByRole('button', {
        name: `sidepanel.aiAssistant.action.rejectNamed ${JSON.stringify({ summary: SUMMARY('400') })}`,
      }),
    ).toBeTruthy();
  });

  it('keeps the other pending cards in the dock after one is approved', () => {
    const { rerender, metrics } = renderChat(
      [QUESTION, answer(FOUR.map((id) => action(id, 'pending')))],
      0,
    );

    fireEvent.click(approveButton('400'));
    expect(chat.current.decide).toHaveBeenCalledWith(
      expect.objectContaining({ id: '400' }),
      true,
      undefined,
    );

    metrics.scrollHeight = 1400;
    setEntries([
      QUESTION,
      answer([
        action('397', 'pending'),
        action('398', 'pending'),
        action('399', 'pending'),
        action('400', 'executed'),
      ]),
      report('Server 400 was removed.'),
    ]);
    rerender(<ChatBody />);

    // The three still waiting sit in the dock, newest last, ready to approve.
    const items = within(dock()).getAllByRole('listitem');
    expect(
      items.map((item) => within(item).getByText(/server \d+$/).textContent),
    ).toEqual(['397', '398', '399'].map(SUMMARY));
    expect(
      within(dock()).getByText(
        `sidepanel.aiAssistant.pendingTitle ${JSON.stringify({ count: 3 })}`,
      ),
    ).toBeTruthy();
    expect(approveButton('397')).toBeTruthy();
    expect(within(dock()).queryByText(SUMMARY('400'))).toBeNull();

    // The decided card stays in the transcript, with the report at the bottom.
    const transcript = screen.getByTestId('ai-assistant-scroll');
    expect(within(transcript).getByText(SUMMARY('400'))).toBeTruthy();
    expect(
      within(transcript).getByText('sidepanel.aiAssistant.action.executed'),
    ).toBeTruthy();
    expect(
      within(transcript).getByText('Server 400 was removed.'),
    ).toBeTruthy();
    expect(metrics.scrollTop).toBe(1000);
  });

  it('shows rejected cards in the transcript and hides the empty dock', () => {
    renderChat(
      [
        QUESTION,
        answer([action('361', 'rejected'), action('362', 'executed')]),
      ],
      0,
    );

    const transcript = screen.getByTestId('ai-assistant-scroll');
    expect(within(transcript).getByText(SUMMARY('361'))).toBeTruthy();
    expect(
      within(transcript).getByText('sidepanel.aiAssistant.action.rejected'),
    ).toBeTruthy();
    expect(within(transcript).getByText(SUMMARY('362'))).toBeTruthy();
    expect(screen.queryByTestId('ai-assistant-pending-dock')).toBeNull();
  });
});
