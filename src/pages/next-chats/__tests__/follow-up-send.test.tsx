/* eslint-disable check-file/folder-naming-convention -- Jest test discovery uses __tests__. */
/* eslint-env jest */
import { MessageType } from '@/constants/chat';
import { FollowUpOption, IAnswer, IMessage } from '@/interfaces/database/chat';
import { act, renderHook, waitFor } from '@testing-library/react';
import * as mockWebStreams from 'node:stream/web';
import * as mockReact from 'react';
import { useSendMessage } from '../hooks/use-send-chat-message';

type ConversationBeforeSend = {
  targetConversationId: string;
  currentMessages: IMessage[];
};

type SendRequest = {
  conversation_id: string;
  live_tts: boolean;
  messages: IMessage[];
};

type SendResponse = {
  response: { status: number };
  data: { code: number };
};

const mockSend = jest.fn<
  Promise<SendResponse | undefined>,
  [SendRequest, AbortController]
>();
const mockCreateConversation = jest.fn<
  Promise<ConversationBeforeSend | undefined>,
  [string]
>();
const mockAddNewestQuestion = jest.fn();
const mockAddNewestAnswer = jest.fn();
const mockSetDerivedMessages = jest.fn<
  void,
  [React.SetStateAction<IMessage[]>]
>();
const mockRemoveLatestMessage = jest.fn();
const mockRemoveMessageById = jest.fn();
const mockRemoveMessagesAfterCurrentMessage = jest.fn();
const mockClearFiles = jest.fn();
const mockRegenerateMessage = jest.fn();
const mockToastError = jest.fn();
const mockAnswer: IAnswer = { answer: '' };
let mockDone = true;
let mockIsUploading = false;
let mockFiles: NonNullable<IMessage['files']> = [];
let mockConversationId = 'conversation-one';

jest.mock('@/hooks/logic-hooks', () => ({
  useHandleMessageInputChange() {
    const [value, setValue] = mockReact.useState('');
    return {
      value,
      setValue,
      handleInputChange: (event: React.ChangeEvent<HTMLTextAreaElement>) =>
        setValue(event.target.value),
    };
  },
  useSendMessageWithSse: () => ({
    send: mockSend,
    answer: mockAnswer,
    done: mockDone,
  }),
  useSelectDerivedMessages() {
    const [derivedMessages, setDerivedMessages] = mockReact.useState<
      IMessage[]
    >([]);
    const trackSetDerivedMessages = mockReact.useCallback(
      (next: React.SetStateAction<IMessage[]>) => {
        mockSetDerivedMessages(next);
        setDerivedMessages(next);
      },
      [],
    );
    return {
      scrollRef: mockReact.useRef(null),
      messageContainerRef: mockReact.useRef(null),
      setDerivedMessages: trackSetDerivedMessages,
      derivedMessages,
      addNewestAnswer: mockAddNewestAnswer,
      addNewestQuestion: mockAddNewestQuestion,
      removeLatestMessage: mockRemoveLatestMessage,
      removeMessageById: mockRemoveMessageById,
      removeMessagesAfterCurrentMessage: mockRemoveMessagesAfterCurrentMessage,
    };
  },
  useRegenerateMessage: () => ({
    regenerateMessage: mockRegenerateMessage,
  }),
}));
jest.mock('@/hooks/use-chat-request', () => ({
  useFetchDialog: () => ({ data: { prompt_config: { tts: false } } }),
  useGetChatSearchParams: () => ({
    conversationId: mockConversationId,
    isNew: 'false',
  }),
}));
jest.mock('sonner', () => ({
  toast: { error: (message: string) => mockToastError(message) },
}));
jest.mock('../hooks/use-chat-url', () => ({
  useCreateConversationBeforeSendMessage: () => ({
    createConversationBeforeSendMessage: mockCreateConversation,
  }),
}));
jest.mock('../hooks/use-select-conversation-list', () => ({
  useFindPrologueFromDialogList: () => '',
}));
jest.mock('../hooks/use-upload-file', () => ({
  useUploadFile: () => ({
    handleUploadFile: jest.fn(),
    isUploading: mockIsUploading,
    removeFile: jest.fn(),
    files: mockFiles,
    clearFiles: mockClearFiles,
  }),
}));
jest.mock('react-router', () => ({
  useParams: () => ({ id: 'assistant-one' }),
}));
jest.mock('eventsource-parser/stream', () => {
  // Keep the real SSE parser and byte decoding pipeline; jsdom only lacks
  // the Web Streams globals supplied by the supported Node runtime.
  Object.defineProperties(globalThis, {
    ReadableStream: {
      configurable: true,
      value: mockWebStreams.ReadableStream,
    },
    TextDecoderStream: {
      configurable: true,
      value: mockWebStreams.TextDecoderStream,
    },
    TransformStream: {
      configurable: true,
      value: mockWebStreams.TransformStream,
    },
  });
  return jest.requireActual<typeof import('eventsource-parser/stream')>(
    'eventsource-parser/stream',
  );
});

function deferred<T>() {
  let resolve!: (value: T | PromiseLike<T>) => void;
  const promise = new Promise<T>((resolvePromise) => {
    resolve = resolvePromise;
  });
  return { promise, resolve };
}

function renderSendHook(controllerRef = { current: new AbortController() }) {
  return renderHook(() => useSendMessage(controllerRef));
}

function expectNoTextSubmission() {
  expect(mockCreateConversation).not.toHaveBeenCalled();
  expect(mockAddNewestQuestion).not.toHaveBeenCalled();
  expect(mockSend).not.toHaveBeenCalled();
  expect(mockClearFiles).not.toHaveBeenCalled();
}

function createVoiceStream(signal: AbortSignal) {
  let controller!: ReadableStreamDefaultController<Uint8Array>;
  const body = new ReadableStream<Uint8Array>({
    start(sourceController) {
      controller = sourceController;
    },
  });
  const abort = () =>
    controller.error(
      new DOMException('The request was aborted.', 'AbortError'),
    );
  signal.addEventListener('abort', abort, { once: true });

  return {
    response: new Response(body, {
      status: 200,
      headers: { 'Content-Type': 'text/event-stream' },
    }),
    emit(type: string, data: Record<string, unknown>) {
      controller.enqueue(
        new TextEncoder().encode(`data: ${JSON.stringify({ type, data })}\n\n`),
      );
    },
    close() {
      signal.removeEventListener('abort', abort);
      controller.close();
    },
  };
}

describe('follow-up questions reuse the real text-send flow', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockDone = true;
    mockIsUploading = false;
    mockFiles = [];
    mockConversationId = 'conversation-one';
    mockCreateConversation.mockReset().mockResolvedValue({
      targetConversationId: 'conversation-one',
      currentMessages: [],
    });
    mockSend.mockReset().mockResolvedValue({
      response: { status: 200 },
      data: { code: 0 },
    });
    mockClearFiles.mockImplementation(() => {
      mockFiles = [];
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('sends the explicit question from an empty composer without waiting for a draft update', async () => {
    const { result } = renderSendHook();
    const question = '申请失业保险金需要什么材料？';
    let accepted = false;

    expect(result.current.value).toBe('');
    await act(async () => {
      accepted = await result.current.sendFollowUpQuestion(question);
    });

    expect(accepted).toBe(true);
    expect(mockCreateConversation).toHaveBeenCalledWith(question);
    expect(mockAddNewestQuestion).toHaveBeenCalledTimes(1);
    expect(mockAddNewestQuestion).toHaveBeenCalledWith(
      expect.objectContaining({
        content: question,
        role: MessageType.User,
        conversationId: 'conversation-one',
      }),
      '',
      undefined,
    );
    expect(mockSend).toHaveBeenCalledTimes(1);
    expect(mockSend.mock.calls[0][0]).toMatchObject({
      conversation_id: 'conversation-one',
      live_tts: false,
      messages: [{ content: question, role: MessageType.User, files: [] }],
    });
    expect(result.current.value).toBe('');
  });

  it('keeps ordinary composer submission and its attachments on the same send flow', async () => {
    const attachment = new File(['材料'], '申请材料.txt', {
      type: 'text/plain',
    });
    mockFiles = [attachment];
    const { result } = renderSendHook();
    const draft = '请根据附件检查办理材料';
    act(() => result.current.setValue(draft));
    let accepted = false;

    await act(async () => {
      accepted = await result.current.handlePressEnter();
    });

    expect(accepted).toBe(true);
    expect(mockCreateConversation).toHaveBeenCalledWith(draft);
    expect(mockSend.mock.calls[0][0].messages).toEqual([
      expect.objectContaining({ content: draft, files: [attachment] }),
    ]);
    expect(result.current.value).toBe('');
    expect(mockClearFiles).toHaveBeenCalledTimes(1);
  });

  it('locks before conversation creation so simultaneous recommendations cannot add duplicate questions', async () => {
    const creation = deferred<ConversationBeforeSend | undefined>();
    mockCreateConversation.mockReturnValueOnce(creation.promise);
    const { result } = renderSendHook();
    let firstSubmission: Promise<boolean> | undefined;
    let duplicateAccepted = true;

    await act(async () => {
      firstSubmission = result.current.sendFollowUpQuestion('领取条件是什么？');
      duplicateAccepted =
        await result.current.sendFollowUpQuestion('需要准备哪些材料？');
    });

    expect(duplicateAccepted).toBe(false);
    expect(mockCreateConversation).toHaveBeenCalledTimes(1);
    expect(mockAddNewestQuestion).not.toHaveBeenCalled();
    expect(mockSend).not.toHaveBeenCalled();

    await act(async () => {
      creation.resolve({
        targetConversationId: 'conversation-one',
        currentMessages: [],
      });
      expect(await firstSubmission).toBe(true);
    });
    expect(mockAddNewestQuestion).toHaveBeenCalledTimes(1);
    expect(mockSend).toHaveBeenCalledTimes(1);
  });

  it('holds the lock until the send settles and releases it for a later recommendation', async () => {
    const sending = deferred<SendResponse>();
    mockSend.mockReturnValueOnce(sending.promise);
    const { result } = renderSendHook();
    let firstSubmission: Promise<boolean> | undefined;

    await act(async () => {
      firstSubmission = result.current.sendFollowUpQuestion('领取条件是什么？');
    });
    expect(mockSend).toHaveBeenCalledTimes(1);
    let duplicateAccepted = true;
    await act(async () => {
      duplicateAccepted =
        await result.current.sendFollowUpQuestion('需要准备哪些材料？');
    });

    expect(duplicateAccepted).toBe(false);
    expect(mockCreateConversation).toHaveBeenCalledTimes(1);
    expect(mockAddNewestQuestion).toHaveBeenCalledTimes(1);
    expect(mockSend).toHaveBeenCalledTimes(1);

    await act(async () => {
      sending.resolve({ response: { status: 200 }, data: { code: 0 } });
      expect(await firstSubmission).toBe(true);
    });
    await act(async () => {
      expect(
        await result.current.sendFollowUpQuestion('需要准备哪些材料？'),
      ).toBe(true);
    });
    expect(mockSend).toHaveBeenCalledTimes(2);
    expect(mockAddNewestQuestion).toHaveBeenCalledTimes(2);
  });

  it('preserves an existing user draft instead of replacing it with the recommendation', async () => {
    const { result } = renderSendHook();
    const draft = '我还没有写完的问题';
    act(() => result.current.setValue(draft));

    await act(async () => {
      expect(
        await result.current.sendFollowUpQuestion('需要准备哪些材料？'),
      ).toBe(false);
    });

    expect(result.current.value).toBe(draft);
    expectNoTextSubmission();
  });

  it('preserves selected attachments and rejects the recommendation', async () => {
    const attachment = new File(['材料'], '申请材料.txt');
    mockFiles = [attachment];
    const { result } = renderSendHook();

    await act(async () => {
      expect(
        await result.current.sendFollowUpQuestion('需要准备哪些材料？'),
      ).toBe(false);
    });

    expect(mockFiles).toEqual([attachment]);
    expectNoTextSubmission();
  });

  it.each(['answer streaming', 'attachment upload'])(
    'rejects recommendations while %s is busy',
    async (busyState) => {
      mockDone = busyState !== 'answer streaming';
      mockIsUploading = busyState === 'attachment upload';
      const { result } = renderSendHook();

      await act(async () => {
        expect(
          await result.current.sendFollowUpQuestion('需要准备哪些材料？'),
        ).toBe(false);
      });

      expectNoTextSubmission();
    },
  );

  it('rejects recommendations while a real voice request is pending', async () => {
    const voiceResponse = deferred<Response>();
    const fetchVoice = jest
      .spyOn(globalThis, 'fetch')
      .mockReturnValueOnce(voiceResponse.promise);
    const { result } = renderSendHook();
    let voiceRequest: Promise<void> | undefined;
    await act(async () => {
      voiceRequest = result.current.retryVoiceMessage('voice-message');
    });

    expect(fetchVoice).toHaveBeenCalledTimes(1);
    expect(result.current.sendLoading).toBe(true);
    await act(async () => {
      expect(
        await result.current.sendFollowUpQuestion('需要准备哪些材料？'),
      ).toBe(false);
    });
    expectNoTextSubmission();

    await act(async () => {
      voiceResponse.resolve(new Response(null, { status: 200 }));
      await voiceRequest;
    });
    expect(result.current.sendLoading).toBe(false);
  });

  it('releases its lock when conversation preparation cannot create a target', async () => {
    mockCreateConversation.mockResolvedValueOnce(undefined);
    const { result } = renderSendHook();

    await act(async () => {
      expect(
        await result.current.sendFollowUpQuestion('领取条件是什么？'),
      ).toBe(false);
    });
    expect(mockAddNewestQuestion).not.toHaveBeenCalled();
    expect(mockSend).not.toHaveBeenCalled();
    await act(async () => {
      expect(
        await result.current.sendFollowUpQuestion('需要准备哪些材料？'),
      ).toBe(true);
    });
    expect(mockSend).toHaveBeenCalledTimes(1);
  });

  it.each(['aborted controller', 'missing response'])(
    'does not accept a %s as a completed answer',
    async (interruption) => {
      const sending = deferred<SendResponse | undefined>();
      mockSend.mockReturnValueOnce(sending.promise);
      const controllerRef = { current: new AbortController() };
      const requestController = controllerRef.current;
      const { result } = renderSendHook(controllerRef);
      let submission: Promise<boolean> | undefined;

      await act(async () => {
        submission = result.current.sendFollowUpQuestion('领取条件是什么？');
      });
      expect(mockSend).toHaveBeenCalledTimes(1);

      if (interruption === 'aborted controller') {
        requestController.abort();
        // The stop action replaces the ref for the next send. The current
        // request must still inspect the controller it actually used.
        controllerRef.current = new AbortController();
      }
      await act(async () => {
        sending.resolve(
          interruption === 'missing response'
            ? undefined
            : { response: { status: 200 }, data: { code: 0 } },
        );
        expect(await submission).toBe(false);
      });
      if (interruption === 'aborted controller') {
        expect(result.current.value).toBe('');
        expect(mockToastError).not.toHaveBeenCalled();
      }

      const requestMessage = mockSend.mock.calls[0][0].messages[0];
      const interruptedAssistant: IMessage & { final: boolean } = {
        id: requestMessage.id,
        role: MessageType.Assistant,
        content: '未完成的部分回答',
        conversationId: 'conversation-one',
        final: true,
      };
      const sameIdFromAnotherConversation = {
        ...interruptedAssistant,
        conversationId: 'conversation-two',
      };
      const userMessage: IMessage & { final: boolean } = {
        ...requestMessage,
        conversationId: 'conversation-one',
        final: true,
      };
      expect(mockSetDerivedMessages).toHaveBeenCalledTimes(1);
      const updateMessages = mockSetDerivedMessages.mock.calls[0][0];
      if (typeof updateMessages !== 'function') {
        throw new Error('Interrupted sends must update existing messages.');
      }
      expect(
        updateMessages([
          userMessage,
          interruptedAssistant,
          sameIdFromAnotherConversation,
        ]),
      ).toEqual([
        userMessage,
        { ...interruptedAssistant, final: false },
        sameIdFromAnotherConversation,
      ]);
    },
  );

  it.each([
    { description: 'missing response', response: undefined },
    {
      description: 'HTTP failure',
      response: { response: { status: 503 }, data: { code: 0 } },
    },
    {
      description: 'business failure',
      response: { response: { status: 200 }, data: { code: 102 } },
    },
  ])(
    'restores a failed recommendation to an empty draft and reports $description',
    async ({ response }) => {
      mockSend.mockResolvedValueOnce(response);
      const question = '灵活就业人员第一次参保，需要准备哪些完整申请材料？';
      const { result } = renderSendHook();

      await act(async () => {
        expect(await result.current.sendFollowUpQuestion(question)).toBe(false);
      });

      expect(result.current.value).toBe(question);
      expect(mockToastError).toHaveBeenCalledTimes(1);
      expect(mockToastError.mock.calls[0][0]).toEqual(expect.any(String));
      expect(mockToastError.mock.calls[0][0].length).toBeGreaterThan(0);
    },
  );

  it.each([
    { description: 'missing response', response: undefined },
    {
      description: 'HTTP failure',
      response: { response: { status: 503 }, data: { code: 0 } },
    },
  ])(
    'preserves a new user draft written before a recommendation ends with $description',
    async ({ response }) => {
      const sending = deferred<SendResponse | undefined>();
      mockSend.mockReturnValueOnce(sending.promise);
      const { result } = renderSendHook();
      let submission: Promise<boolean> | undefined;
      await act(async () => {
        submission = result.current.sendFollowUpQuestion('领取条件是什么？');
      });
      const newerDraft = '我现在正在写另一个问题，请保留';
      act(() => result.current.setValue(newerDraft));

      await act(async () => {
        sending.resolve(response);
        expect(await submission).toBe(false);
      });

      expect(result.current.value).toBe(newerDraft);
      expect(mockToastError).toHaveBeenCalledTimes(1);
    },
  );

  it('does not restore or toast a failed recommendation after switching conversations', async () => {
    const sending = deferred<SendResponse | undefined>();
    mockSend.mockReturnValueOnce(sending.promise);
    const { result, rerender } = renderSendHook();
    let submission: Promise<boolean> | undefined;
    await act(async () => {
      submission = result.current.sendFollowUpQuestion('领取条件是什么？');
    });
    mockConversationId = 'conversation-two';
    rerender();

    await act(async () => {
      sending.resolve({ response: { status: 503 }, data: { code: 0 } });
      expect(await submission).toBe(false);
    });

    expect(result.current.value).toBe('');
    expect(mockToastError).not.toHaveBeenCalled();
  });

  it('keeps a partially streamed voice answer unfinished after cancellation', async () => {
    const controllerRef = { current: new AbortController() };
    const stream = createVoiceStream(controllerRef.current.signal);
    jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce(stream.response);
    const { result } = renderSendHook(controllerRef);
    let voiceRequest: Promise<void> | undefined;
    await act(async () => {
      voiceRequest = result.current.retryVoiceMessage('voice-message');
      stream.emit('assistant_started', {
        message: { id: 'voice-answer', content: '' },
      });
    });
    await waitFor(() =>
      expect(result.current.derivedMessages).toEqual([
        expect.objectContaining({ id: 'voice-answer', final: false }),
      ]),
    );

    await act(async () => {
      stream.emit('assistant_delta', {
        message_id: 'voice-answer',
        delta: '可以先核对参保条件',
      });
    });
    await waitFor(() =>
      expect(result.current.derivedMessages[0]).toMatchObject({
        content: '可以先核对参保条件',
        final: false,
      }),
    );

    await act(async () => {
      controllerRef.current.abort();
      await voiceRequest;
    });
    expect(result.current.sendLoading).toBe(false);
    expect(result.current.derivedMessages).toEqual([
      expect.objectContaining({
        id: 'voice-answer',
        content: '可以先核对参保条件',
        conversationId: 'conversation-one',
        final: false,
      }),
    ]);
  });

  it('keeps a voice delta without a start frame unfinished when the transport ends', async () => {
    const controllerRef = { current: new AbortController() };
    const stream = createVoiceStream(controllerRef.current.signal);
    jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce(stream.response);
    const { result } = renderSendHook(controllerRef);

    await act(async () => {
      const voiceRequest = result.current.retryVoiceMessage('voice-message');
      stream.emit('assistant_delta', {
        message_id: 'voice-answer',
        delta: '尚未接收完整的回答',
      });
      stream.close();
      await voiceRequest;
    });

    expect(result.current.sendLoading).toBe(false);
    expect(result.current.derivedMessages).toEqual([
      expect.objectContaining({
        id: 'voice-answer',
        role: MessageType.Assistant,
        content: '尚未接收完整的回答',
        final: false,
      }),
    ]);
  });

  it('marks a voice model error unfinished even if its payload claims completion', async () => {
    const controllerRef = { current: new AbortController() };
    const stream = createVoiceStream(controllerRef.current.signal);
    jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce(stream.response);
    const { result } = renderSendHook(controllerRef);
    let voiceRequest: Promise<void> | undefined;

    await act(async () => {
      voiceRequest = result.current.retryVoiceMessage('voice-message');
      stream.emit('assistant_started', {
        message: { id: 'voice-answer', content: '' },
      });
      stream.emit('assistant_delta', {
        message_id: 'voice-answer',
        delta: '可以先核对参保条件',
      });
      stream.emit('error', {
        stage: 'llm',
        message_id: 'voice-answer',
        message: {
          id: 'voice-answer',
          content: '回答生成失败，请稍后重试',
          final: true,
        },
      });
      stream.close();
      await voiceRequest;
    });

    expect(result.current.sendLoading).toBe(false);
    expect(result.current.loadingAssistantId).toBe('');
    expect(result.current.derivedMessages).toEqual([
      expect.objectContaining({
        id: 'voice-answer',
        content: '回答生成失败，请稍后重试',
        final: false,
      }),
    ]);
  });

  it('marks only a voice completion as finished and preserves server follow-up choices', async () => {
    const options: FollowUpOption[] = [
      {
        id: 'materials',
        label: '申请材料',
        question: '办理时需要准备什么材料？',
      },
    ];
    const controllerRef = { current: new AbortController() };
    const stream = createVoiceStream(controllerRef.current.signal);
    jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce(stream.response);
    const { result } = renderSendHook(controllerRef);
    let voiceRequest: Promise<void> | undefined;

    await act(async () => {
      voiceRequest = result.current.retryVoiceMessage('voice-message');
      stream.emit('assistant_started', {
        message: { id: 'voice-answer', content: '' },
      });
      stream.emit('assistant_delta', {
        message_id: 'voice-answer',
        delta: '可以先核对参保条件，再准备申请材料。',
      });
    });
    await waitFor(() =>
      expect(result.current.derivedMessages[0]).toMatchObject({
        content: '可以先核对参保条件，再准备申请材料。',
        final: false,
      }),
    );

    await act(async () => {
      stream.emit('assistant_done', {
        message: {
          id: 'voice-answer',
          content: '可以先核对参保条件，再准备申请材料。',
          follow_up_options: options,
        },
      });
      stream.close();
      await voiceRequest;
    });

    expect(result.current.sendLoading).toBe(false);
    expect(result.current.loadingAssistantId).toBe('');
    expect(result.current.derivedMessages).toEqual([
      expect.objectContaining({
        id: 'voice-answer',
        role: MessageType.Assistant,
        conversationId: 'conversation-one',
        final: true,
        follow_up_options: options,
      }),
    ]);
  });
});
