import { NextMessageInput } from '@/components/message-input/next';
import MessageItem from '@/components/message-item';
import PdfSheet from '@/components/pdf-drawer';
import { useClickDrawer } from '@/components/pdf-drawer/hooks';
import { FollowUpPanel } from '@/components/renshe/follow-up-panel';
import {
  buildFollowUpOptions,
  selectFollowUpAnswer,
} from '@/components/renshe/follow-up-questions';
import { TopicGuide } from '@/components/renshe/topic-guide';
import { readChatHandoff, TopicKey } from '@/components/renshe/topics';
import {
  matchTemplatesFromContext,
  OFFICIAL_FORM_TEMPLATES,
  OfficialFormTemplate,
} from '@/data/official-form-templates';
import { MessageType } from '@/constants/chat';
import {
  useFetchDialog,
  useGetChatSearchParams,
} from '@/hooks/use-chat-request';
import { useFetchUserInfo } from '@/hooks/use-user-setting-request';
import { IClientConversation } from '@/interfaces/database/chat';
import { buildMessageUuidWithRole } from '@/utils/chat';
import { useEffect, useRef, useState, type MutableRefObject } from 'react';
import { useLocation, useNavigate } from 'react-router';
import {
  useGetSendButtonDisabled,
  useSendButtonDisabled,
} from '../../hooks/use-button-disabled';
import { useCreateConversationBeforeUploadDocument } from '../../hooks/use-create-conversation';
import { useSendMessage } from '../../hooks/use-send-chat-message';
import { CHAT_ENTRY_META, ChatEntryKey } from '../../entry-utils';
import { buildMessageItemReference } from '../../utils';
import { PdfMaterialModal } from '../pdf-material-modal';

const mergeVoiceMeta = (previousVoice: any, incomingVoice: any) => {
  if (!incomingVoice) {
    return previousVoice;
  }

  if (incomingVoice.kind === 'segments') {
    const previousSegments =
      previousVoice?.kind === 'segments' ? (previousVoice.segments ?? []) : [];

    return {
      ...(previousVoice?.kind === 'segments' ? previousVoice : {}),
      ...incomingVoice,
      kind: 'segments' as const,
      file_id: undefined,
      local_url: undefined,
      segments: (incomingVoice.segments ?? []).map((segment: any) => {
        const previousSegment = previousSegments.find(
          (item: any) => item.seq === segment.seq,
        );
        return {
          ...segment,
          object_url: segment.file_id
            ? undefined
            : (segment.object_url ?? previousSegment?.object_url),
        };
      }),
    };
  }

  return {
    ...(previousVoice ?? {}),
    ...incomingVoice,
    kind: 'single' as const,
    segments: undefined,
    local_url: incomingVoice.local_url ?? previousVoice?.local_url,
  };
};

const mergeMessagesWithLocalVoice = (
  previous: IClientConversation['message'],
  incoming: IClientConversation['message'],
) => {
  const previousMap = new Map(
    previous.map((message) => [`${message.role}:${message.id}`, message]),
  );

  const nextMessages = incoming.map((message) => {
    const previousMessage = previousMap.get(`${message.role}:${message.id}`);
    if (!previousMessage) {
      return message;
    }

    return {
      ...previousMessage,
      ...message,
      voice: mergeVoiceMeta(previousMessage.voice, message.voice),
    };
  });

  const nextKeys = new Set(
    nextMessages.map((message) => `${message.role}:${message.id}`),
  );

  previous.forEach((message) => {
    const key = `${message.role}:${message.id}`;
    if (!nextKeys.has(key)) {
      nextMessages.push(message);
    }
  });

  return nextMessages;
};

interface IProps {
  controllerRef: MutableRefObject<AbortController>;
  stopOutputMessage(): void;
  conversation: IClientConversation;
  serviceEntry?: ChatEntryKey;
}

export function SingleChatBox({
  controllerRef,
  stopOutputMessage,
  conversation,
  serviceEntry,
}: IProps) {
  const {
    assistantVoiceAutoPlayNonceMap,
    consumeAssistantVoiceAutoPlay,
    value,
    setValue,
    scrollRef,
    messageContainerRef,
    sendLoading,
    loadingAssistantId,
    derivedMessages,
    isUploading,
    handleInputChange,
    handlePressEnter,
    sendFollowUpQuestion,
    hasPendingFiles,
    handleVoiceSubmit,
    handleGenerateTable,
    regenerateMessage,
    removeMessageById,
    retryVoiceMessage,
    handleUploadFile,
    removeFile,
    setDerivedMessages,
  } = useSendMessage(controllerRef);
  const location = useLocation();
  const navigate = useNavigate();
  const [topic, setTopic] = useState<TopicKey>(
    () => readChatHandoff(location.state).topic || 'social',
  );
  const consumedHandoffRef = useRef<string>();

  useEffect(() => {
    const handoff = readChatHandoff(location.state);
    if (
      (!handoff.draft && !handoff.topic) ||
      consumedHandoffRef.current === location.key
    )
      return;
    consumedHandoffRef.current = location.key;
    if (handoff.draft) setValue(handoff.draft);
    if (handoff.topic) setTopic(handoff.topic);
    navigate(`${location.pathname}${location.search}`, {
      replace: true,
      state: null,
    });
  }, [
    location.key,
    location.pathname,
    location.search,
    location.state,
    navigate,
    setValue,
  ]);
  const { data: userInfo } = useFetchUserInfo();
  const { data: currentDialog } = useFetchDialog();
  const { createConversationBeforeUploadDocument } =
    useCreateConversationBeforeUploadDocument();
  const { conversationId } = useGetChatSearchParams();
  const disabled = useGetSendButtonDisabled();
  const sendDisabled = useSendButtonDisabled(value);
  const { visible, hideModal, documentId, selectedChunk, clickDocumentButton } =
    useClickDrawer();
  const hydratedConversationIdRef = useRef('');
  const [generatedFormTemplate, setGeneratedFormTemplate] =
    useState<OfficialFormTemplate | null>(null);
  const [matchedTemplates, setMatchedTemplates] = useState<
    OfficialFormTemplate[]
  >(OFFICIAL_FORM_TEMPLATES);

  useEffect(() => {
    const serverConversationId = conversation?.id ?? '';
    const messages = conversation?.message;
    if (
      serverConversationId &&
      Array.isArray(messages) &&
      messages.length > 0
    ) {
      setDerivedMessages((previous) => {
        const switchedConversation =
          hydratedConversationIdRef.current !== serverConversationId;
        const sameConversationMessages = previous.filter(
          (message) => message.conversationId === serverConversationId,
        );
        hydratedConversationIdRef.current = serverConversationId;

        if (switchedConversation || previous.length === 0) {
          return sameConversationMessages.length > 0
            ? mergeMessagesWithLocalVoice(sameConversationMessages, messages)
            : messages;
        }

        return mergeMessagesWithLocalVoice(previous, messages);
      });
    }
  }, [conversation?.id, conversation?.message, setDerivedMessages]);

  useEffect(() => {
    // Clear the message list after deleting the conversation.
    if (conversationId === '') {
      hydratedConversationIdRef.current = '';
      setDerivedMessages([]);
    }
  }, [conversationId, setDerivedMessages]);

  const followUpAnswer = sendLoading
    ? undefined
    : selectFollowUpAnswer(derivedMessages, conversationId, conversation?.id);
  const followUpOptions = followUpAnswer
    ? buildFollowUpOptions(followUpAnswer.message, followUpAnswer.userQuestions)
    : [];
  const followUpBlockedReason = value.trim()
    ? '输入框里已有问题，发送或清空后可选择。'
    : isUploading || hasPendingFiles
      ? '请先发送或移除附件，再选择后续问题。'
      : undefined;

  const isServiceHall = Boolean(serviceEntry);
  const welcomeConfig = serviceEntry
    ? CHAT_ENTRY_META[serviceEntry]
    : undefined;
  const hasUserMessages = derivedMessages.some(
    (message) => message.role === MessageType.User,
  );

  const handleQuickQuestionClick = (question: string) => {
    if (disabled || sendLoading) return;
    if (value.trim()) {
      setValue(question);
      return;
    }
    void sendFollowUpQuestion(question);
  };

  const handleOpenOfficialForm = () => {
    const contextTexts = [
      ...derivedMessages.map((m) => m.content || ''),
      value,
      currentDialog?.name || '',
    ].filter(Boolean);
    const ranked = matchTemplatesFromContext(
      contextTexts,
      currentDialog?.business_type || currentDialog?.business_type_name,
    );
    setMatchedTemplates(ranked);
    setGeneratedFormTemplate(ranked[0] || OFFICIAL_FORM_TEMPLATES[0]);
  };

  return (
    <section
      className={
        isServiceHall
          ? 'flex h-full min-h-0 flex-col'
          : 'flex h-full min-h-0 flex-col gap-3 p-3 sm:p-5'
      }
    >
      <div
        ref={messageContainerRef}
        className={
          isServiceHall
            ? 'min-h-0 min-w-0 flex-1 overflow-auto p-3 sm:p-6'
            : 'min-h-0 min-w-0 flex-1 overflow-auto'
        }
      >
        {!hasUserMessages &&
          (welcomeConfig ? (
            <div className="mx-auto max-w-3xl py-2 sm:py-4">
              <div className="rounded-2xl border border-[var(--gov-border)] bg-white p-4 shadow-sm sm:p-6">
                <h2 className="text-lg font-bold text-[var(--gov-text)]">
                  您好，欢迎使用{welcomeConfig.welcomeTitle}
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-[var(--gov-muted)]">
                  请直接输入或语音说出您要咨询的问题。办理类事项将按适用条件、所需材料、办理流程与相关表格清晰解答，确认办理意向后可直接预览并打印申请表。
                </p>
                <div className="mt-4">
                  <div className="mb-2.5 text-xs font-semibold text-[#1558a0]">
                    常见咨询问题
                  </div>
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {welcomeConfig.questions.map((item) => (
                      <button
                        key={item.label}
                        type="button"
                        disabled={sendLoading || disabled}
                        onClick={() => handleQuickQuestionClick(item.question)}
                        className="gov-question-option bg-white"
                      >
                        <span className="min-w-0 flex-1 text-sm leading-snug">
                          {item.label}
                        </span>
                        <span className="shrink-0 rounded-md bg-[#eaf3fb] px-2 py-0.5 text-[11px] font-semibold text-[#1558a0]">
                          {item.tag}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="mx-auto mb-6 max-w-2xl py-4">
              <h2 className="mb-2 text-xl font-bold">
                您好，有什么人社问题想咨询？
              </h2>
              <p className="mb-5 text-sm leading-relaxed text-text-secondary">
                选择常见问题或在下方输入，确认后发送。回答依据当前助手关联的知识库生成。
              </p>
              <TopicGuide
                key={topic}
                initialTopic={topic}
                disabled={sendLoading}
                onSelectQuestion={setValue}
              />
            </div>
          ))}
        {(!isServiceHall || hasUserMessages) && (
          <div className="w-full sm:pr-3">
            {derivedMessages?.map((message, i) => {
              return (
                <MessageItem
                  variant={isServiceHall ? 'service-hall' : 'default'}
                  entryLabel={welcomeConfig?.label}
                  businessTypeName={currentDialog.business_type_name}
                  loading={
                    message.role === MessageType.Assistant &&
                    sendLoading &&
                    message.id === loadingAssistantId
                  }
                  key={buildMessageUuidWithRole(message)}
                  item={message}
                  assistantVoiceAutoPlayNonce={
                    message.role === MessageType.Assistant
                      ? assistantVoiceAutoPlayNonceMap[message.id]
                      : undefined
                  }
                  onAssistantVoiceAutoPlayConsumed={
                    consumeAssistantVoiceAutoPlay
                  }
                  conversationId={conversationId}
                  nickname={userInfo.nickname}
                  avatar={userInfo.avatar}
                  avatarDialog={currentDialog.icon}
                  reference={buildMessageItemReference(
                    {
                      message: derivedMessages,
                      reference: conversation.reference,
                    },
                    message,
                  )}
                  clickDocumentButton={clickDocumentButton}
                  index={i}
                  removeMessageById={removeMessageById}
                  regenerateMessage={regenerateMessage}
                  retryVoiceMessage={retryVoiceMessage}
                  sendLoading={sendLoading}
                ></MessageItem>
              );
            })}
            {followUpAnswer && followUpOptions.length > 0 && (
              <div className={isServiceHall ? 'max-w-3xl pb-3 pt-1' : 'pb-3 pt-1 sm:pl-12'}>
                <FollowUpPanel
                  key={`${conversationId}:assistant:${followUpAnswer.message.id}`}
                  options={followUpOptions}
                  disabled={disabled || Boolean(followUpBlockedReason)}
                  disabledReason={followUpBlockedReason}
                  onSelect={(option) => sendFollowUpQuestion(option.question)}
                />
              </div>
            )}
          </div>
        )}
        <div ref={scrollRef} />
      </div>
      <NextMessageInput
        variant={isServiceHall ? 'service-hall' : 'default'}
        disabled={disabled}
        sendDisabled={sendDisabled}
        sendLoading={sendLoading}
        showUploadIcon={false}
        showActionLabels
        value={value}
        onInputChange={handleInputChange}
        onPressEnter={handlePressEnter}
        onVoiceSubmit={handleVoiceSubmit}
        onGenerateTable={
          isServiceHall ? handleOpenOfficialForm : handleGenerateTable
        }
        conversationId={conversationId}
        createConversationBeforeUploadDocument={
          createConversationBeforeUploadDocument
        }
        stopOutputMessage={stopOutputMessage}
        onUpload={handleUploadFile}
        isUploading={isUploading}
        removeFile={removeFile}
      />
      {visible && (
        <PdfSheet
          visible={visible}
          hideModal={hideModal}
          documentId={documentId}
          chunk={selectedChunk}
        ></PdfSheet>
      )}
      {isServiceHall && (
        <PdfMaterialModal
          template={generatedFormTemplate}
          allTemplates={matchedTemplates}
          onSelectTemplate={(tpl) => setGeneratedFormTemplate(tpl)}
          prefill={{
            applicantName: currentDialog?.name,
            idCardNumber: currentDialog?.id_card_number,
            conversationTexts: derivedMessages.map((m) => m.content || ''),
          }}
          onClose={() => setGeneratedFormTemplate(null)}
        />
      )}
    </section>
  );
}
