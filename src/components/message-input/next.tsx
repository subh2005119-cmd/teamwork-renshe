'use client';

import {
  FileUpload,
  FileUploadDropzone,
  FileUploadItem,
  FileUploadItemDelete,
  FileUploadItemMetadata,
  FileUploadItemPreview,
  FileUploadItemProgress,
  FileUploadList,
  FileUploadTrigger,
  type FileUploadProps,
} from '@/components/file-upload';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { t } from 'i18next';
import { CircleStop, Paperclip, Send, TableIcon, Upload, X } from 'lucide-react';
import * as React from 'react';
import { toast } from 'sonner';
import { AudioButton, RecordedVoicePayload } from '../ui/audio-button';

interface IProps {
  disabled: boolean;
  value: string;
  sendDisabled: boolean;
  sendLoading: boolean;
  conversationId: string;
  uploadMethod?: string;
  isShared?: boolean;
  showUploadIcon?: boolean;
  showActionLabels?: boolean;
  variant?: 'default' | 'service-hall';
  placeholder?: string;
  isUploading?: boolean;
  onPressEnter(...prams: any[]): void;
  onVoiceSubmit?(payload: RecordedVoicePayload): void;
  onInputChange: React.ChangeEventHandler<HTMLTextAreaElement>;
  createConversationBeforeUploadDocument?(message: string): Promise<any>;
  stopOutputMessage?(): void;
  onUpload?: NonNullable<FileUploadProps['onUpload']>;
  removeFile?(file: File): void;
  onGenerateTable?(): void;
}

export function NextMessageInput({
  isUploading = false,
  value,
  sendDisabled,
  sendLoading,
  disabled,
  showUploadIcon = true,
  showActionLabels = false,
  variant = 'default',
  placeholder,
  onUpload,
  onInputChange,
  onVoiceSubmit,
  stopOutputMessage,
  onPressEnter,
  removeFile,
  onGenerateTable,
}: IProps) {
  const [files, setFiles] = React.useState<File[]>([]);

  const onFileReject = React.useCallback((file: File, message: string) => {
    toast(message, {
      description: `"${file.name.length > 20 ? `${file.name.slice(0, 20)}...` : file.name}" has been rejected`,
    });
  }, []);

  const submit = React.useCallback(() => {
    if (isUploading) return;
    onPressEnter();
    setFiles([]);
  }, [isUploading, onPressEnter]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  };

  const onSubmit = React.useCallback(
    (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      submit();
    },
    [submit],
  );

  const handleRemoveFile = React.useCallback(
    (file: File) => () => {
      removeFile?.(file);
    },
    [removeFile],
  );

  if (variant === 'service-hall') {
    return (
      <div className="border-t border-[var(--gov-border)] bg-[#eaf3fb] p-2.5 sm:p-4">
        <form
          onSubmit={onSubmit}
          className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-2.5"
        >
          <Textarea
            value={value}
            onChange={onInputChange}
            placeholder={
              placeholder ||
              '请输入您想咨询的人社问题，如养老转移、退休申领、医保异地备案…'
            }
            rows={1}
            className="field-sizing-content order-1 min-h-[2.65rem] max-h-28 w-full min-w-0 resize-none rounded-xl border border-[var(--gov-border)] bg-white px-3.5 py-2 text-sm leading-6 text-[var(--gov-text)] shadow-none placeholder:text-[#72879b] focus-visible:border-[#2979c2] focus-visible:ring-0 sm:order-2 sm:min-h-[2.75rem] sm:flex-1 sm:px-4 sm:py-2.5"
            disabled={isUploading || disabled || sendLoading}
            onKeyDown={handleKeyDown}
          />
          <div className="order-2 flex items-center justify-between gap-2 sm:contents">
            <div className="flex flex-wrap items-center gap-1.5 sm:contents">
              {onVoiceSubmit && (
                <div className="shrink-0 sm:order-1">
                  <AudioButton
                    onSubmit={onVoiceSubmit}
                    showLabel
                    label={t('chat.voiceInput', { defaultValue: '语音输入' })}
                  />
                </div>
              )}
              {onGenerateTable && !sendLoading && (
                <button
                  type="button"
                  disabled={sendLoading || isUploading}
                  onClick={onGenerateTable}
                  title={t('chat.generateTable') || '生成业务表格'}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[var(--gov-border)] bg-white px-3 py-2 text-xs font-semibold text-[#1558a0] transition hover:bg-[#dceeff] disabled:opacity-50 sm:order-3 sm:py-2.5"
                >
                  <TableIcon className="h-4 w-4" aria-hidden="true" />
                  <span>生成表格</span>
                </button>
              )}
            </div>
            {sendLoading ? (
              <button
                type="button"
                onClick={stopOutputMessage}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[#e29c9c] bg-white px-4 py-2 text-sm font-semibold text-[#b91c1c] transition hover:bg-[#fef2f2] sm:order-4 sm:py-2.5"
              >
                <CircleStop className="h-4 w-4" aria-hidden="true" />
                <span>停止</span>
              </button>
            ) : (
              <button
                type="submit"
                disabled={
                  sendDisabled || isUploading || sendLoading || !value.trim()
                }
                className="gov-primary-button shrink-0 px-4 py-2 text-sm sm:order-4 sm:px-5 sm:py-2.5"
              >
                <span>发送</span>
                <Send className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </form>
      </div>
    );
  }

  return (
    <FileUpload
      value={files}
      onValueChange={setFiles}
      onUpload={onUpload}
      onFileReject={onFileReject}
      className="relative w-full items-center "
      disabled={isUploading || disabled}
    >
      <FileUploadDropzone
        tabIndex={-1}
        onClick={(event) => event.preventDefault()}
        className="absolute top-0 left-0 z-0 flex size-full items-center justify-center rounded-none border-none bg-background/50 p-0 opacity-0 backdrop-blur transition-opacity duration-200 ease-out data-[dragging]:z-10 data-[dragging]:opacity-100"
      >
        <div className="flex flex-col items-center gap-1 text-center">
          <div className="flex items-center justify-center rounded-full border p-2.5">
            <Upload className="size-6 text-muted-foreground" />
          </div>
          <p className="font-medium text-sm">Drag & drop files here</p>
          <p className="text-muted-foreground text-xs">
            Upload max 5 files each up to 5MB
          </p>
        </div>
      </FileUploadDropzone>
      <form
        onSubmit={onSubmit}
        className="relative flex w-full flex-col gap-2.5 rounded-md border border-input px-3 py-2 outline-none focus-within:ring-1 focus-within:ring-ring/50"
      >
        <FileUploadList
          orientation="horizontal"
          className="overflow-x-auto px-0 py-1"
        >
          {files.map((file, index) => (
            <FileUploadItem key={index} value={file} className="max-w-52 p-1.5">
              <FileUploadItemPreview className="size-8 [&>svg]:size-5">
                <FileUploadItemProgress variant="fill" />
              </FileUploadItemPreview>
              <FileUploadItemMetadata size="sm" />
              <FileUploadItemDelete asChild>
                <Button
                  type="button"
                  variant="secondary"
                  size="icon"
                  className="-top-1 -right-1 absolute size-4 shrink-0 cursor-pointer rounded-full"
                  onClick={handleRemoveFile(file)}
                >
                  <X className="size-2.5" />
                </Button>
              </FileUploadItemDelete>
            </FileUploadItem>
          ))}
        </FileUploadList>
        
        {/* ✅ 确保 Textarea 的 value 绑定的是 props.value */}
        <Textarea
          value={value}
          onChange={onInputChange}
          placeholder={t('chat.messagePlaceholder')}
          className="field-sizing-content min-h-10 w-full resize-none border-0 bg-transparent p-0 shadow-none focus-visible:ring-0 dark:bg-transparent"
          disabled={isUploading || disabled || sendLoading}
          onKeyDown={handleKeyDown}
        />
        
        <div
          className={cn('flex flex-wrap items-center justify-between gap-1.5', {
            'justify-end': !showUploadIcon,
          })}
        >
          {showUploadIcon && (
            <FileUploadTrigger asChild>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="size-7 rounded-sm"
                disabled={isUploading || sendLoading}
              >
                <Paperclip className="size-3.5" />
                <span className="sr-only">Attach file</span>
              </Button>
            </FileUploadTrigger>
          )}
          {sendLoading ? (
            <Button
              type="button"
              onClick={stopOutputMessage}
              className="size-5 rounded-sm"
            >
              <CircleStop />
            </Button>
          ) : (
            <div
              className={cn('flex items-center', {
                'gap-3': !showActionLabels,
                'gap-2': showActionLabels,
              })}
            >
              {onVoiceSubmit && (
                <AudioButton
                  onSubmit={onVoiceSubmit}
                  showLabel={showActionLabels}
                  label={t('chat.voiceInput', { defaultValue: '语音输入' })}
                />
              )}
              {onGenerateTable && (
                <Button
                  type="button"
                  variant="ghost"
                  size={showActionLabels ? 'default' : 'icon'}
                  className={cn('rounded-sm', {
                    'size-7': !showActionLabels,
                    'h-8 px-3 text-xs': showActionLabels,
                  })}
                  disabled={sendLoading || isUploading}
                  onClick={onGenerateTable}
                  title={t('chat.generateTable') || '生成业务表格'}
                >
                  <TableIcon className="size-3.5" />
                  {showActionLabels && (
                    <span>
                      {t('chat.generateTableShort', {
                        defaultValue: '生成表格',
                      })}
                    </span>
                  )}
                </Button>
              )}
              <Button
                type="submit"
                className={cn('rounded-sm', {
                  'size-5': !showActionLabels,
                  'h-8 px-3 text-xs': showActionLabels,
                })}
                disabled={
                  sendDisabled || isUploading || sendLoading || !value.trim()
                }
              >
                <Send />
                {showActionLabels && (
                  <span>
                    {t('chat.textInput', { defaultValue: '文字输入' })}
                  </span>
                )}
                <span className="sr-only">Send message</span>
              </Button>
            </div>
          )}
        </div>
      </form>
    </FileUpload>
  );
}
