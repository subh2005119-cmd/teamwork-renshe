import { MoreButton } from '@/components/more-button';
import { RAGFlowAvatar } from '@/components/ragflow-avatar';
import { Button } from '@/components/ui/button';
import { SearchInput } from '@/components/ui/input';
import { useSetModalState } from '@/hooks/common-hooks';
import {
  useFetchDialog,
  useGetChatSearchParams,
} from '@/hooks/use-chat-request';
import { cn } from '@/lib/utils';
import { PanelLeftClose, PanelRightClose, Plus } from 'lucide-react';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useHandleClickConversationCard } from '../hooks/use-click-card';
import { useSelectDerivedConversationList } from '../hooks/use-select-conversation-list';
import { ConversationDropdown } from './conversation-dropdown';

type SessionProps = Pick<
  ReturnType<typeof useHandleClickConversationCard>,
  'handleConversationCardClick'
> & { switchSettingVisible(): void; hasSingleChatBox: boolean };
export function Sessions({
  hasSingleChatBox,
  handleConversationCardClick,
  switchSettingVisible,
}: SessionProps) {
  const { t } = useTranslation();
  const {
    list: conversationList,
    addTemporaryConversation,
    removeTemporaryConversation,
    handleInputChange,
    searchString,
  } = useSelectDerivedConversationList();
  const { data } = useFetchDialog();
  const { visible, switchVisible } = useSetModalState(true);

  const handleCardClick = useCallback(
    (conversationId: string, isNew: boolean) => () => {
      handleConversationCardClick(conversationId, isNew);
    },
    [handleConversationCardClick],
  );

  const { conversationId } = useGetChatSearchParams();

  if (!visible) {
    return (
      <Button
        variant="outline"
        className="shrink-0 self-start"
        onClick={switchVisible}
        aria-label="展开咨询记录"
      >
        <PanelRightClose className="size-4" />
        <span className="ml-1 md:hidden">咨询记录</span>
      </Button>
    );
  }

  return (
    <aside
      className="gov-sessions gov-surface flex w-60 shrink-0 flex-col rounded-2xl p-4"
      aria-label="我的咨询记录"
    >
      <section className="flex items-center text-base justify-between gap-2">
        <div className="flex gap-3 items-center min-w-0">
          <RAGFlowAvatar
            avatar={data.icon}
            name={data.name}
            className="size-8"
          ></RAGFlowAvatar>
          <span className="flex-1 truncate">{data.name}</span>
        </div>
        <button
          type="button"
          className="rounded-md p-1.5 hover:bg-bg-card"
          aria-label="收起咨询记录"
          onClick={switchVisible}
        >
          <PanelLeftClose className="size-4" />
        </button>
      </section>
      <Button className="my-4 w-full gap-2" onClick={addTemporaryConversation}>
        <Plus className="size-4" />
        新建政策咨询
      </Button>
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-base font-bold">{t('chat.conversations')}</span>
          <span className="text-text-secondary text-xs">
            {conversationList.length}
          </span>
        </div>
      </div>
      <div className="pb-4">
        <SearchInput
          onChange={handleInputChange}
          value={searchString}
          aria-label="搜索咨询记录"
        ></SearchInput>
      </div>
      <div className="gov-session-list min-h-0 flex-1 space-y-2 overflow-auto">
        {conversationList.length === 0 && (
          <p className="px-2 py-4 text-sm text-text-secondary">
            {searchString
              ? '未找到相关咨询'
              : '暂无咨询记录，点击上方按钮开始咨询。'}
          </p>
        )}
        {conversationList.map((x) => (
          <div
            key={x.id}
            className={cn(
              'group flex items-center gap-1 rounded-xl border border-transparent px-2 py-1.5 hover:bg-bg-card',
              {
                'border-border-button bg-bg-card': conversationId === x.id,
              },
            )}
          >
            <button
              type="button"
              onClick={handleCardClick(x.id, x.is_new)}
              aria-current={conversationId === x.id ? 'true' : undefined}
              className="min-w-0 flex-1 truncate p-1.5 text-left text-sm"
              title={x.name}
            >
              {x.name}
            </button>
            <ConversationDropdown
              conversation={x}
              removeTemporaryConversation={removeTemporaryConversation}
            >
              <MoreButton></MoreButton>
            </ConversationDropdown>
          </div>
        ))}
      </div>
      <div className="py-2">
        <Button
          className="w-full"
          onClick={switchSettingVisible}
          disabled={!hasSingleChatBox}
          variant={'outline'}
        >
          {t('chat.chatSetting')}
        </Button>
      </div>
    </aside>
  );
}
