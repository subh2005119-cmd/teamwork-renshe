/* eslint-disable check-file/folder-naming-convention -- Jest test discovery uses __tests__. */
/* eslint-env jest */
import { MessageType } from '@/constants/chat';
import { IClientConversation, IMessage } from '@/interfaces/database/chat';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import * as mockReact from 'react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { SingleChatBox } from '../chat/chat-box/single-chat-box';
import ChatList from '../index';

let mockDialogs = [{ id: 'one', name: '社保问答助手' }];
let mockTotal = 1;
const mockPressEnter = jest.fn();
const mockSendFollowUpQuestion = jest.fn<Promise<boolean>, [string]>();
let mockConversationId = '';
let mockChatMessages: IMessage[] = [];
let mockSendLoading = false;
let mockHasPendingFiles = false;

jest.mock('@/hooks/use-chat-request', () => {
  const { useState } = jest.requireActual<typeof import('react')>('react');
  const { useSearchParams } =
    jest.requireActual<typeof import('react-router')>('react-router');
  return {
    useFetchDialog: () => ({ data: { name: '政策问答助手', icon: '' } }),
    useGetChatSearchParams: () => ({ conversationId: mockConversationId }),
    useFetchDialogList() {
      const [params, setParams] = useSearchParams();
      const [searchString, setSearchString] = useState('');
      return {
        data: { dialogs: mockDialogs, total: mockTotal },
        loading: false,
        pagination: {
          current: Number(params.get('page') || 1),
          pageSize: 10,
          total: mockTotal,
        },
        searchString,
        setPagination: ({ page }: { page: number }) =>
          setParams({ page: String(page) }),
        handleInputChange: (event: React.ChangeEvent<HTMLInputElement>) => {
          setSearchString(event.target.value);
          setParams({ query: event.target.value });
        },
      };
    },
  };
});

jest.mock('@/components/message-input/next', () => ({
  NextMessageInput: ({
    value,
    onInputChange,
  }: {
    value: string;
    onInputChange: React.ChangeEventHandler<HTMLTextAreaElement>;
  }) =>
    mockReact.createElement('textarea', {
      'aria-label': '对话问题',
      value,
      onChange: onInputChange,
    }),
}));
jest.mock('@/components/message-item', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('@/components/pdf-drawer', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('@/components/pdf-drawer/hooks', () => ({
  useClickDrawer: () => ({ visible: false }),
}));
jest.mock('@/hooks/use-user-setting-request', () => ({
  useFetchUserInfo: () => ({
    data: { nickname: '测试用户', system_role: 'admin' },
    loading: false,
  }),
}));
jest.mock('../hooks/use-create-conversation', () => ({
  useCreateConversationBeforeUploadDocument: () => ({
    createConversationBeforeUploadDocument: jest.fn(),
  }),
}));
jest.mock('../hooks/use-button-disabled', () => ({
  useGetSendButtonDisabled: () => false,
  useSendButtonDisabled: () => false,
}));
jest.mock('../utils', () => ({ buildMessageItemReference: jest.fn() }));
jest.mock('../hooks/use-send-chat-message', () => ({
  useSendMessage() {
    const [value, setValue] = mockReact.useState('');
    return {
      value,
      setValue,
      scrollRef: mockReact.useRef(null),
      messageContainerRef: mockReact.useRef(null),
      derivedMessages: mockChatMessages,
      setDerivedMessages: jest.fn(),
      handleInputChange: (event: React.ChangeEvent<HTMLTextAreaElement>) =>
        setValue(event.target.value),
      handlePressEnter: mockPressEnter,
      sendFollowUpQuestion: mockSendFollowUpQuestion,
      hasPendingFiles: mockHasPendingFiles,
      sendLoading: mockSendLoading,
      assistantVoiceAutoPlayNonceMap: {},
    };
  },
}));

jest.mock('../hooks/use-rename-chat', () => ({
  useRenameChat: () => ({
    initialChatName: '',
    chatRenameVisible: false,
    showChatRenameModal: jest.fn(),
    hideChatRenameModal: jest.fn(),
    onChatRenameOk: jest.fn(),
    chatRenameLoading: false,
  }),
}));

jest.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));
jest.mock('@/components/empty/empty', () => ({
  EmptyAppCard: () => mockReact.createElement('div', null, '暂无助手'),
}));
jest.mock('@/components/empty/constant', () => ({
  EmptyCardType: { Chat: 'chat' },
}));
jest.mock('../create-chat-dialog', () => ({ CreateChatDialog: () => null }));
jest.mock('@/services/business-stats-service', () => ({
  __esModule: true,
  default: { listCategories: async () => [] },
}));
jest.mock('../chat-dropdown', () => ({ ChatDropdown: () => null }));
jest.mock('@/components/list-filter-bar', () => ({
  __esModule: true,
  default: ({
    onSearchChange,
    searchString,
    children,
    onChange,
  }: {
    onSearchChange: React.ChangeEventHandler<HTMLInputElement>;
    searchString: string;
    children: React.ReactNode;
    onChange(value: { business_type: string[] }): void;
  }) =>
    mockReact.createElement(
      'div',
      null,
      mockReact.createElement('input', {
        'aria-label': '搜索助手',
        onChange: onSearchChange,
        value: searchString,
      }),
      mockReact.createElement(
        'button',
        { onClick: () => onChange({ business_type: ['job'] }) },
        '筛选就业业务',
      ),
      mockReact.createElement(
        'button',
        { onClick: () => onChange({ business_type: [] }) },
        '清空业务筛选',
      ),
      children,
    ),
}));
jest.mock('@/components/ui/ragflow-pagination', () => ({
  RAGFlowPagination: ({
    onChange,
  }: {
    onChange(page: number, size: number): void;
  }) =>
    mockReact.createElement(
      'button',
      { type: 'button', onClick: () => onChange(2, 10) },
      '下一页',
    ),
}));

function renderList(state?: object) {
  const router = createMemoryRouter(
    [
      { path: '/next-chats', element: <ChatList /> },
      { path: '/next-chat/:id', element: <div>对话页</div> },
    ],
    { initialEntries: [{ pathname: '/next-chats', state }] },
  );
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return router;
}

describe('service-hall question handoff', () => {
  beforeEach(() => {
    mockDialogs = [{ id: 'one', name: '社保问答助手' }];
    mockTotal = 1;
    mockConversationId = '';
    mockChatMessages = [];
    mockSendLoading = false;
    mockHasPendingFiles = false;
  });

  it('sends a single-assistant handoff as route state without exposing the question in its URL', async () => {
    const draft = '医保报销需要哪些家庭资料？';
    const router = renderList({ draft, topic: 'medical' });

    await screen.findByText('对话页');
    expect(router.state.location.pathname).toBe('/next-chat/one');
    expect(router.state.location.search).toBe('');
    expect(router.state.location.state).toEqual({ draft, topic: 'medical' });
  });

  it('retains a pending question across search and pagination before the chosen card forwards it', async () => {
    mockTotal = 2;
    mockDialogs.push({ id: 'two', name: '就业问答助手' });
    const draft = '我的失业保险可以领多久？';
    const router = renderList({ draft, topic: 'job' });

    await waitFor(() => expect(router.state.location.state).toBeNull());
    fireEvent.change(screen.getByRole('textbox', { name: '搜索助手' }), {
      target: { value: '就业' },
    });
    fireEvent.click(screen.getByRole('button', { name: '下一页' }));
    expect(router.state.location.search).toBe('?page=2');
    expect(screen.getByText(draft)).toBeInTheDocument();

    fireEvent.click(screen.getByText('就业问答助手'));
    await screen.findByText('对话页');
    expect(router.state.location.pathname).toBe('/next-chat/two');
    expect(router.state.location.search).toBe('');
    expect(router.state.location.state).toEqual({ draft, topic: 'job' });
  });

  it('keeps manual assistant selection when a cleared search still exposes one stale debounced result', async () => {
    mockTotal = 2;
    mockDialogs.push({ id: 'two', name: '就业问答助手' });
    const draft = '失业保险金需要准备什么申请材料？';
    const router = renderList({ draft, topic: 'job' });
    await waitFor(() => expect(router.state.location.state).toBeNull());

    const search = screen.getByRole('textbox', { name: '搜索助手' });
    fireEvent.change(search, { target: { value: '就业' } });

    // The completed filtered request returned one assistant. When clearing the
    // search, the 500ms debounce has not started a new request yet, so that old
    // result is still visible with total=1 and loading=false.
    mockDialogs = [{ id: 'two', name: '就业问答助手' }];
    mockTotal = 1;
    fireEvent.change(search, { target: { value: '' } });

    await waitFor(() => expect(search).toHaveValue(''));
    expect(router.state.location.pathname).toBe('/next-chats');
    expect(screen.getByText(draft)).toBeInTheDocument();
    expect(screen.queryByText('对话页')).not.toBeInTheDocument();

    fireEvent.click(screen.getByText('就业问答助手'));
    await screen.findByText('对话页');
    expect(router.state.location.pathname).toBe('/next-chat/two');
    expect(router.state.location.state).toEqual({ draft, topic: 'job' });
  });

  it('allows cancellation and never auto-opens an assistant on an ordinary visit', async () => {
    const router = renderList();
    await screen.findByText('社保问答助手');
    expect(router.state.location.pathname).toBe('/next-chats');
    expect(
      screen.queryByRole('button', { name: '取消本次问题' }),
    ).not.toBeInTheDocument();
  });

  it('keeps a carried question for manual selection after filtering down to one business', async () => {
    mockTotal = 2;
    mockDialogs.push({ id: 'two', name: '就业问答助手' });
    const draft = '失业登记怎么办理？';
    const router = renderList({ draft, topic: 'job' });
    await waitFor(() => expect(router.state.location.state).toBeNull());

    mockDialogs = [{ id: 'two', name: '就业问答助手' }];
    mockTotal = 1;
    fireEvent.click(screen.getByRole('button', { name: '筛选就业业务' }));

    expect(router.state.location.pathname).toBe('/next-chats');
    expect(screen.getByText(draft)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '清空业务筛选' }));
    expect(router.state.location.pathname).toBe('/next-chats');

    fireEvent.click(screen.getByText('就业问答助手'));
    await screen.findByText('对话页');
    expect(router.state.location.state).toEqual({ draft, topic: 'job' });
  });

  it('does not auto-open a partial page of a larger assistant list', async () => {
    mockTotal = 15;
    const router = renderList({ draft: '如何办理社保卡？' });
    await waitFor(() => expect(router.state.location.state).toBeNull());
    expect(router.state.location.pathname).toBe('/next-chats');
    fireEvent.click(screen.getByRole('button', { name: '取消本次问题' }));
    expect(screen.queryByText('如何办理社保卡？')).not.toBeInTheDocument();
    fireEvent.click(screen.getByText('社保问答助手'));
    await screen.findByText('对话页');
    expect(router.state.location.state).toBeNull();
  });

  it('consumes a question into the real chat input once without sending it or overwriting later typing', async () => {
    const draft = '需要准备哪些医保报销材料？';
    const emptyConversation: IClientConversation = {
      create_date: '2026-12-07',
      create_time: 0,
      dialog_id: 'one',
      id: '',
      avatar: '',
      message: [],
      reference: [],
      name: '待开始的政策咨询',
      update_date: '2026-12-07',
      update_time: 0,
      is_new: true,
    };
    const router = createMemoryRouter(
      [
        {
          path: '/next-chat/:id',
          element: (
            <SingleChatBox
              controllerRef={{ current: new AbortController() }}
              stopOutputMessage={jest.fn()}
              conversation={emptyConversation}
            />
          ),
        },
      ],
      {
        initialEntries: [
          {
            pathname: '/next-chat/one',
            search: '?isNew=true',
            state: { draft, topic: 'medical' },
          },
        ],
      },
    );
    render(<RouterProvider router={router} />);

    await waitFor(() => expect(router.state.location.state).toBeNull());
    const input = screen.getByRole('textbox', { name: '对话问题' });
    expect(input).toHaveValue(draft);
    expect(router.state.location.search).toBe('?isNew=true');
    expect(screen.getByRole('button', { name: '医保服务' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(mockPressEnter).not.toHaveBeenCalled();

    fireEvent.change(input, { target: { value: '我补充自己的问题内容' } });
    await act(async () => {
      await router.navigate('/next-chat/one?isNew=true&view=chat');
    });
    expect(input).toHaveValue('我补充自己的问题内容');
    expect(mockPressEnter).not.toHaveBeenCalled();

    fireEvent.click(
      screen.getByRole('button', { name: '外地住院医保怎么备案直接结算？' }),
    );
    expect(input).toHaveValue('外地住院医保怎么备案直接结算？');
    expect(mockPressEnter).not.toHaveBeenCalled();
  });
});

describe('answer follow-up options in the real chat container', () => {
  const option = {
    id: 'payment',
    label: '我想进一步了解缴费标准',
    question: '请结合刚才的参保条件，说明缴费标准和缴费方式。',
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockConversationId = 'conversation-one';
    mockChatMessages = [
      {
        id: 'round-one',
        role: MessageType.User,
        content: '灵活就业人员怎样参保？',
        conversationId: mockConversationId,
      },
      {
        id: 'round-one',
        role: MessageType.Assistant,
        content: '可以继续咨询参保条件、缴费标准和办理材料。',
        conversationId: mockConversationId,
        final: true,
        follow_up_options: [option],
      },
    ];
    mockSendLoading = false;
    mockHasPendingFiles = false;
    mockSendFollowUpQuestion.mockResolvedValue(true);
  });

  function renderFollowUpChat() {
    const conversation: IClientConversation = {
      create_date: '2026-12-07',
      create_time: 0,
      dialog_id: 'one',
      id: mockConversationId,
      avatar: '',
      message: mockChatMessages,
      reference: [],
      name: '参保咨询',
      update_date: '2026-12-07',
      update_time: 0,
      is_new: true,
    };
    const router = createMemoryRouter(
      [
        {
          path: '/next-chat/:id',
          element: (
            <SingleChatBox
              controllerRef={{ current: new AbortController() }}
              stopOutputMessage={jest.fn()}
              conversation={conversation}
            />
          ),
        },
      ],
      { initialEntries: ['/next-chat/one'] },
    );
    render(<RouterProvider router={router} />);
    return router;
  }

  it('sends the selected full question, rather than its label or a stale input value', async () => {
    renderFollowUpChat();
    fireEvent.click(screen.getByRole('button', { name: option.label }));
    await waitFor(() =>
      expect(mockSendFollowUpQuestion).toHaveBeenCalledWith(option.question),
    );
    expect(mockSendFollowUpQuestion).toHaveBeenCalledTimes(1);
    expect(mockPressEnter).not.toHaveBeenCalled();
  });

  it('protects an existing draft from shortcut clicks', () => {
    renderFollowUpChat();
    const input = screen.getByRole('textbox', { name: '对话问题' });
    fireEvent.change(input, { target: { value: '我还在编辑自己的问题' } });
    const button = screen.getByRole('button', { name: option.label });
    expect(button).toBeDisabled();
    fireEvent.click(button);
    expect(input).toHaveValue('我还在编辑自己的问题');
    expect(mockSendFollowUpQuestion).not.toHaveBeenCalled();
  });

  it('hides recommendations while an answer is streaming', () => {
    mockSendLoading = true;
    renderFollowUpChat();
    expect(
      screen.queryByRole('button', { name: option.label }),
    ).not.toBeInTheDocument();
  });

  it('keeps dismissal local to one answer and reopens for the next conversation', async () => {
    const router = renderFollowUpChat();
    fireEvent.click(screen.getByRole('button', { name: '暂不选择' }));
    expect(
      screen.queryByRole('button', { name: option.label }),
    ).not.toBeInTheDocument();
    expect(mockSendFollowUpQuestion).not.toHaveBeenCalled();

    mockConversationId = 'conversation-two';
    mockChatMessages = mockChatMessages.map((message) => ({
      ...message,
      id: 'round-two',
      conversationId: mockConversationId,
    }));
    await act(async () => {
      await router.navigate('/next-chat/one?conversationId=conversation-two');
    });
    expect(
      screen.getByRole('button', { name: option.label }),
    ).toBeInTheDocument();
    expect(mockSendFollowUpQuestion).not.toHaveBeenCalled();
  });
});
