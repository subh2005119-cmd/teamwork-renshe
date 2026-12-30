import { MessageType } from '@/constants/chat';
import {
  IMessage,
  IReference,
  IReferenceChunk,
  UploadResponseDataType,
} from '@/interfaces/database/chat';
import classNames from 'classnames';
import { memo, useCallback, useMemo } from 'react';

import { IRegenerateMessage, IRemoveMessageById } from '@/hooks/logic-hooks';
import { cn } from '@/lib/utils';
import { removeThinkBlocks } from '@/utils/chat';
import { BookOpen, RefreshCw } from 'lucide-react';
import MarkdownContent from '../markdown-content';
import { ReferenceDocumentList } from '../next-message-item/reference-document-list';
import { ReferenceImageList } from '../next-message-item/reference-image-list';
import { UploadedMessageFiles } from '../next-message-item/uploaded-message-files';
import {
  PDFDownloadButton,
  extractPDFDownloadInfo,
  removePDFDownloadInfo,
} from '../pdf-download-button';
import { RAGFlowAvatar } from '../ragflow-avatar';
import SvgIcon from '../svg-icon';
import { useTheme } from '../theme-provider';
import { AssistantGroupButton, UserGroupButton } from './group-button';
import styles from './index.module.less';
import { VoiceBubble } from './voice-bubble';

interface IProps extends Partial<IRemoveMessageById>, IRegenerateMessage {
  item: IMessage;
  assistantVoiceAutoPlayNonce?: number;
  onAssistantVoiceAutoPlayConsumed?: (messageId: string, nonce?: number) => void;
  conversationId?: string;
  reference: IReference;
  loading?: boolean;
  sendLoading?: boolean;
  visibleAvatar?: boolean;
  nickname?: string;
  avatar?: string;
  avatarDialog?: string | null;
  clickDocumentButton?: (documentId: string, chunk: IReferenceChunk) => void;
  index: number;
  showLikeButton?: boolean;
  showLoudspeaker?: boolean;
  retryVoiceMessage?(messageId: string): void;
  variant?: 'default' | 'service-hall';
  entryLabel?: string;
  businessTypeName?: string;
}

const MessageItem = ({
  item,
  assistantVoiceAutoPlayNonce,
  onAssistantVoiceAutoPlayConsumed,
  conversationId,
  reference,
  loading = false,
  avatar,
  avatarDialog,
  sendLoading = false,
  clickDocumentButton,
  index,
  removeMessageById,
  regenerateMessage,
  showLikeButton = true,
  showLoudspeaker = true,
  visibleAvatar = true,
  retryVoiceMessage,
  variant = 'default',
  entryLabel,
  businessTypeName,
}: IProps) => {
  const { theme } = useTheme();
  const isAssistant = item.role === MessageType.Assistant;
  const isUser = item.role === MessageType.User;

  const uploadedFiles = useMemo(() => {
    return item?.files ?? [];
  }, [item?.files]);

  const referenceDocumentList = useMemo(() => {
    return reference?.doc_aggs ?? [];
  }, [reference?.doc_aggs]);

  // Extract PDF download info from message content
  const pdfDownloadInfo = useMemo(
    () => extractPDFDownloadInfo(item.content),
    [item.content],
  );

  // If we have PDF download info, extract the remaining text
  const messageContent = useMemo(() => {
    if (!pdfDownloadInfo) return removeThinkBlocks(item.content);

    // Remove the JSON part from the content to avoid showing it
    return removeThinkBlocks(removePDFDownloadInfo(item.content, pdfDownloadInfo));
  }, [item.content, pdfDownloadInfo]);

  const handleRegenerateMessage = useCallback(() => {
    regenerateMessage?.(item);
  }, [regenerateMessage, item]);

  if (variant === 'service-hall') {
    if (isUser) {
      return (
        <div className="mb-3.5 flex justify-end sm:mb-4">
          <div className="flex max-w-[92%] flex-col items-end gap-1.5 sm:max-w-[82%]">
            <div className="gov-blue-bg w-full rounded-2xl rounded-tr-sm px-3.5 py-2.5 text-sm leading-relaxed text-white shadow-sm sm:px-4 sm:py-3">
              <div className="flex items-center justify-between gap-3 text-[11px] text-blue-100">
                <span>{item.voice ? '语音提问' : '文字提问'}</span>
              </div>
              {item.voice && (
                <div className="mt-2">
                  <VoiceBubble
                    assistantVoiceAutoPlayNonce={assistantVoiceAutoPlayNonce}
                    onAssistantVoiceAutoPlayConsumed={
                      onAssistantVoiceAutoPlayConsumed
                    }
                    conversationId={conversationId}
                    messageId={item.id}
                    role={item.role}
                    loading={loading}
                    voice={item.voice}
                    onRetry={retryVoiceMessage}
                  />
                </div>
              )}
              {messageContent && (
                <div className="mt-1 whitespace-pre-wrap break-words">
                  {messageContent}
                </div>
              )}
            </div>
            {Array.isArray(uploadedFiles) && uploadedFiles.length > 0 && (
              <UploadedMessageFiles
                files={uploadedFiles as UploadResponseDataType[]}
              />
            )}
            <UserGroupButton
              content={messageContent}
              messageId={item.id}
              removeMessageById={removeMessageById}
              regenerateMessage={regenerateMessage && handleRegenerateMessage}
              sendLoading={sendLoading}
            />
          </div>
        </div>
      );
    }

    return (
      <div className="mb-3.5 flex justify-start sm:mb-4">
        <div className="min-w-0 w-full max-w-3xl space-y-3 overflow-hidden rounded-2xl rounded-tl-sm border border-[var(--gov-border)] bg-white p-3.5 shadow-sm sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e5f0fa] pb-2.5 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-bold text-[#1558a0]">人社智能助手</span>
              {entryLabel && (
                <span className="rounded-md bg-[#eaf3fb] px-2 py-0.5 font-semibold text-[#1558a0]">
                  {entryLabel}
                </span>
              )}
              {businessTypeName && (
                <span className="rounded-md bg-[#dcfce7] px-2 py-0.5 font-semibold text-[#15803d]">
                  {businessTypeName}
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {index !== 0 && (
                <AssistantGroupButton
                  messageId={item.id}
                  content={messageContent}
                  prompt={item.prompt}
                  showLikeButton={showLikeButton}
                  audioBinary={item.audio_binary}
                  showLoudspeaker={showLoudspeaker && !item.voice && !loading}
                />
              )}
              {index !== 0 && regenerateMessage && !loading && (
                <button
                  type="button"
                  onClick={handleRegenerateMessage}
                  disabled={sendLoading}
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--gov-border)] bg-[#f4f9fd] px-2.5 py-1 text-xs font-medium text-[#355474] transition hover:bg-[#eaf3fb] disabled:opacity-50"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>重新生成</span>
                </button>
              )}
            </div>
          </div>

          {pdfDownloadInfo && (
            <PDFDownloadButton downloadInfo={pdfDownloadInfo} className="mb-2" />
          )}

          {item.voice && (
            <VoiceBubble
              assistantVoiceAutoPlayNonce={assistantVoiceAutoPlayNonce}
              onAssistantVoiceAutoPlayConsumed={
                onAssistantVoiceAutoPlayConsumed
              }
              conversationId={conversationId}
              messageId={item.id}
              role={item.role}
              loading={loading}
              voice={item.voice}
              onRetry={retryVoiceMessage}
            />
          )}

          {messageContent && (
            <div className="min-w-0 break-words text-sm leading-relaxed text-[var(--gov-text)]">
              <MarkdownContent
                loading={loading}
                content={messageContent}
                reference={reference}
                clickDocumentButton={clickDocumentButton}
              />
            </div>
          )}

          <ReferenceImageList
            referenceChunks={reference.chunks}
            messageContent={messageContent}
          />

          {referenceDocumentList.length > 0 && (
            <div className="rounded-xl border border-[#d6e6f5] bg-[#f4f9fd] px-3.5 py-2.5">
              <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#1558a0]">
                <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                <span>参考政策依据</span>
              </div>
              <ReferenceDocumentList list={referenceDocumentList} />
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      className={classNames(styles.messageItem, {
        [styles.messageItemLeft]: item.role === MessageType.Assistant,
        [styles.messageItemRight]: item.role === MessageType.User,
      })}
    >
      <section
        className={classNames(styles.messageItemSection, {
          [styles.messageItemSectionLeft]: item.role === MessageType.Assistant,
          [styles.messageItemSectionRight]: item.role === MessageType.User,
        })}
      >
        <div
          className={classNames(styles.messageItemContent, {
            [styles.messageItemContentReverse]: item.role === MessageType.User,
          })}
        >
          {visibleAvatar &&
            (item.role === MessageType.User ? (
              <RAGFlowAvatar
                className="size-10"
                avatar={avatar ?? '/logo.svg'}
                isPerson
              />
            ) : avatarDialog ? (
              <RAGFlowAvatar
                className="size-10"
                avatar={avatarDialog}
                isPerson
              />
            ) : (
              <SvgIcon
                name={'assistant'}
                width={'100%'}
                className={cn('size-10 fill-current')}
              ></SvgIcon>
            ))}

          <section className="flex gap-2 flex-1 flex-col">
            {isAssistant ? (
              index !== 0 && (
                <AssistantGroupButton
                  messageId={item.id}
                  content={messageContent}
                  prompt={item.prompt}
                  showLikeButton={showLikeButton}
                  audioBinary={item.audio_binary}
                  showLoudspeaker={showLoudspeaker && !item.voice && !loading}
                ></AssistantGroupButton>
              )
            ) : (
              <UserGroupButton
                content={messageContent}
                messageId={item.id}
                removeMessageById={removeMessageById}
                regenerateMessage={regenerateMessage && handleRegenerateMessage}
                sendLoading={sendLoading}
              ></UserGroupButton>
            )}
            {/* Show PDF download button if download info is present */}
            {pdfDownloadInfo && (
              <PDFDownloadButton
                downloadInfo={pdfDownloadInfo}
                className="mb-2"
              />
            )}
            {item.voice && (
              <VoiceBubble
                assistantVoiceAutoPlayNonce={assistantVoiceAutoPlayNonce}
                onAssistantVoiceAutoPlayConsumed={
                  onAssistantVoiceAutoPlayConsumed
                }
                conversationId={conversationId}
                messageId={item.id}
                role={item.role}
                loading={loading}
                voice={item.voice}
                onRetry={retryVoiceMessage}
              />
            )}
            {/* Show message content if there's any text besides the download */}
            {messageContent && (
              <div
                className={cn(
                  isAssistant
                    ? theme === 'dark'
                      ? styles.messageTextDark
                      : styles.messageText
                    : styles.messageUserText,
                  { '!bg-bg-card': !isAssistant },
                )}
              >
                <MarkdownContent
                  loading={loading}
                  content={messageContent}
                  reference={reference}
                  clickDocumentButton={clickDocumentButton}
                ></MarkdownContent>
              </div>
            )}
            {isAssistant && (
              <ReferenceImageList
                referenceChunks={reference.chunks}
                messageContent={messageContent}
              ></ReferenceImageList>
            )}
            {isAssistant && referenceDocumentList.length > 0 && (
              <ReferenceDocumentList
                list={referenceDocumentList}
              ></ReferenceDocumentList>
            )}
            {isUser &&
              Array.isArray(uploadedFiles) &&
              uploadedFiles.length > 0 && (
                <UploadedMessageFiles
                  files={uploadedFiles as UploadResponseDataType[]}
                ></UploadedMessageFiles>
              )}
          </section>
        </div>
      </section>
    </div>
  );
};

export default memo(MessageItem);
