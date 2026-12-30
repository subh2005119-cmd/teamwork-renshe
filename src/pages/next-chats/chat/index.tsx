import EmbedDialog from '@/components/embed-dialog';
import { useShowEmbedModal } from '@/components/embed-dialog/use-show-embed-dialog';
import { MoreButton } from '@/components/more-button';
import { Button } from '@/components/ui/button';
import { SearchInput } from '@/components/ui/input';
import { SharedFrom } from '@/constants/chat';
import { useSetModalState } from '@/hooks/common-hooks';
import { useNavigatePage } from '@/hooks/logic-hooks/navigate-hooks';
import {
  useFetchConversationManually,
  useFetchDialog,
  useGetChatSearchParams,
} from '@/hooks/use-chat-request';
import { useSystemRoleAccess } from '@/hooks/use-system-role-access';
import { useFetchUserInfo } from '@/hooks/use-user-setting-request';
import {
  IClientConversation,
  IConversation,
} from '@/interfaces/database/chat';
import { Header } from '@/layouts/next-header';
import { Routes } from '@/routes';
import chatService from '@/services/next-chat-service';
import { isEmpty } from 'lodash';
import {
  ArrowLeft,
  Briefcase,
  Clock,
  FileText,
  History,
  List,
  LogOut,
  MessageSquareText,
  Settings2,
  Shield,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import {
  CHAT_ENTRY_META,
  ChatEntryKey,
  isChatEntryKey,
  readDialogEntry,
  readUserDialogs,
  recordUserDialog,
  resolveEntryFromBusinessType,
  saveDialogEntry,
} from '../entry-utils';
import { useHandleClickConversationCard } from '../hooks/use-click-card';
import { useSelectDerivedConversationList } from '../hooks/use-select-conversation-list';
import { ChatSettings } from './app-settings/chat-settings';
import { MultipleChatBox } from './chat-box/multiple-chat-box';
import { SingleChatBox } from './chat-box/single-chat-box';
import { ConversationDropdown } from './conversation-dropdown';
import { MaterialsPanel } from './materials-panel';
import { useAddChatBox } from './use-add-box';
import { useSwitchDebugMode } from './use-switch-debug-mode';

type ViewTab = 'chat' | 'materials';

interface HistoryConversationItem extends IConversation {
  dialog_name?: string;
  entry?: ChatEntryKey;
}

const ENTRY_ICONS: Record<ChatEntryKey, typeof MessageSquareText> = {
  general: MessageSquareText,
  medical_social: Shield,
  employment: Briefcase,
};

function formatHistoryDate(raw?: string, timestamp?: number) {
  if (timestamp && Number.isFinite(timestamp)) {
    const d = new Date(timestamp);
    if (!Number.isNaN(d.getTime())) {
      const pad = (n: number) => String(n).padStart(2, '0');
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
    }
  }
  if (!raw) return '';
  return raw.replace('T', ' ').replace(/\.\d+Z?$/, '');
}

export default function Chat() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { navigateToChatList } = useNavigatePage();
  const { data } = useFetchDialog();
  const { data: userInfo } = useFetchUserInfo();
  const { isAdminLike } = useSystemRoleAccess();
  const { t } = useTranslation();

  const [currentConversation, setCurrentConversation] =
    useState<IClientConversation>({} as IClientConversation);
  const [activeTab, setActiveTab] = useState<ViewTab>('chat');
  const [historyOpen, setHistoryOpen] = useState(false);
  const [accountHistory, setAccountHistory] = useState<
    HistoryConversationItem[]
  >([]);

  const { fetchConversationManually } = useFetchConversationManually();

  const { handleConversationCardClick, controllerRef, stopOutputMessage } =
    useHandleClickConversationCard();
  const { visible: settingVisible, switchVisible: switchSettingVisible } =
    useSetModalState(false);

  const { isDebugMode, switchDebugMode } = useSwitchDebugMode();
  const { removeChatBox, addChatBox, chatBoxIds, hasSingleChatBox } =
    useAddChatBox(isDebugMode);

  const { hideEmbedModal, embedVisible, beta } = useShowEmbedModal();

  const { conversationId, isNew } = useGetChatSearchParams();

  const {
    list: conversationList,
    removeTemporaryConversation,
    handleInputChange,
    searchString,
  } = useSelectDerivedConversationList();

  // 解析当前聊天页归属的咨询入口（仅保留该入口 + 业务材料管理两个标签）
  const activeEntry: ChatEntryKey = useMemo(() => {
    const queryEntry = searchParams.get('entry');
    if (isChatEntryKey(queryEntry)) return queryEntry;
    const saved = readDialogEntry(id);
    if (saved) return saved;
    if (data?.business_type || data?.business_type_name) {
      return resolveEntryFromBusinessType(
        data.business_type,
        data.business_type_name,
      );
    }
    return 'general';
  }, [searchParams, id, data?.business_type, data?.business_type_name]);

  const entryMeta = CHAT_ENTRY_META[activeEntry];
  const EntryIcon = ENTRY_ICONS[activeEntry];

  useEffect(() => {
    if (id && activeEntry) {
      saveDialogEntry(id, activeEntry);
    }
  }, [id, activeEntry]);

  useEffect(() => {
    if (id && data?.name) {
      recordUserDialog(
        id,
        {
          name: data.name,
          businessTypeName: data.business_type_name,
          entry: activeEntry,
        },
        userInfo?.email,
      );
    }
  }, [id, data?.name, data?.business_type_name, activeEntry, userInfo?.email]);

  // 方案 B：普通用户退出再进入后，可在「历史咨询」抽屉查看本账号下历史创建的全部对话记录
  const refreshAccountHistory = useCallback(async () => {
    if (isAdminLike) return;
    const savedDialogs = readUserDialogs(userInfo?.email);
    const dialogIds = Array.from(
      new Set([id, ...savedDialogs.map((d) => d.id)].filter(Boolean)),
    ) as string[];

    const results = await Promise.all(
      dialogIds.map(async (dialogId) => {
        try {
          const { data: resp } = await chatService.listConversation(
            { params: { dialog_id: dialogId } },
            true,
          );
          const list = Array.isArray(resp?.data)
            ? (resp.data as IConversation[])
            : [];
          const meta = savedDialogs.find((d) => d.id === dialogId);
          return list.map((conv) => ({
            ...conv,
            dialog_id: conv.dialog_id || dialogId,
            dialog_name:
              meta?.name || (dialogId === id ? data?.name : undefined),
            entry: meta?.entry || readDialogEntry(dialogId),
          }));
        } catch {
          return [] as HistoryConversationItem[];
        }
      }),
    );

    const merged = results
      .flat()
      .sort((a, b) => (b.update_time || 0) - (a.update_time || 0));
    setAccountHistory(merged);
  }, [isAdminLike, userInfo?.email, id, data?.name]);

  useEffect(() => {
    if (!isAdminLike) {
      void refreshAccountHistory();
    }
  }, [isAdminLike, refreshAccountHistory, conversationList.length]);

  useEffect(() => {
    if (historyOpen && !isAdminLike) {
      void refreshAccountHistory();
    }
  }, [historyOpen, isAdminLike, refreshAccountHistory]);

  const displayedHistory: HistoryConversationItem[] = useMemo(() => {
    if (isAdminLike) {
      return conversationList;
    }
    const kw = searchString.trim().toLowerCase();
    const combined = new Map<string, HistoryConversationItem>();
    conversationList.forEach((conv) => {
      combined.set(conv.id, {
        ...conv,
        dialog_id: conv.dialog_id || id || '',
        dialog_name: data?.name,
        entry: activeEntry,
      });
    });
    accountHistory.forEach((conv) => {
      if (!combined.has(conv.id)) {
        combined.set(conv.id, conv);
      }
    });
    const list = Array.from(combined.values()).sort(
      (a, b) => (b.update_time || 0) - (a.update_time || 0),
    );
    return kw
      ? list.filter((item) => (item.name || '').toLowerCase().includes(kw))
      : list;
  }, [
    isAdminLike,
    conversationList,
    accountHistory,
    searchString,
    id,
    data?.name,
    activeEntry,
  ]);

  const fetchConversation: typeof handleConversationCardClick = useCallback(
    async (convId, isNewConv) => {
      if (!convId || isNewConv) {
        setCurrentConversation({} as IClientConversation);
        return;
      }

      try {
        const conversation = await fetchConversationManually(convId);
        if (!isEmpty(conversation)) {
          setCurrentConversation(conversation);
          return;
        }
      } catch {
        // Ignore fetch failures for not-yet-persisted temporary conversations.
      }
    },
    [fetchConversationManually],
  );

  const handleHistoryItemClick = useCallback(
    (conv: HistoryConversationItem) => {
      setHistoryOpen(false);
      setActiveTab('chat');
      if (conv.dialog_id && conv.dialog_id !== id) {
        stopOutputMessage();
        const targetEntry = conv.entry || readDialogEntry(conv.dialog_id);
        const query = new URLSearchParams();
        query.set('conversationId', conv.id);
        if (targetEntry) query.set('entry', targetEntry);
        navigate(`${Routes.Chat}/${conv.dialog_id}?${query.toString()}`);
        return;
      }
      handleConversationCardClick(conv.id, Boolean(conv.is_new));
      void fetchConversation(conv.id, Boolean(conv.is_new));
    },
    [
      id,
      stopOutputMessage,
      navigate,
      handleConversationCardClick,
      fetchConversation,
    ],
  );

  useEffect(() => {
    void fetchConversation(conversationId, isNew === 'true');
  }, [conversationId, fetchConversation, isNew]);

  useEffect(() => {
    if (!historyOpen && !settingVisible) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (historyOpen) setHistoryOpen(false);
        if (settingVisible) switchSettingVisible();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [historyOpen, settingVisible, switchSettingVisible]);

  if (isDebugMode) {
    return (
      <section className="gov-app flex h-full flex-col overflow-auto">
        <Header />
        <div className="flex flex-wrap items-center justify-between gap-3 p-3 sm:p-5">
          <span className="text-lg sm:text-2xl">
            {t('chat.multipleModels')} ({chatBoxIds.length}/3)
          </span>
          <Button variant={'ghost'} onClick={switchDebugMode}>
            {t('chat.exit')} <LogOut />
          </Button>
        </div>
        <MultipleChatBox
          chatBoxIds={chatBoxIds}
          controllerRef={controllerRef}
          removeChatBox={removeChatBox}
          addChatBox={addChatBox}
          stopOutputMessage={stopOutputMessage}
          conversation={currentConversation}
        ></MultipleChatBox>
      </section>
    );
  }

  return (
    <section className="gov-app flex h-full min-h-0 flex-col">
      <Header />

      {/* 贴近 renshe-web-new 的主工作区：顶部仅保留「当前咨询入口 + 业务材料管理」两个标签，删去新咨询 */}
      <main className="no-print mx-auto flex min-h-0 w-full max-w-6xl flex-1 flex-col gap-2.5 px-2.5 py-2.5 sm:gap-3.5 sm:px-6 sm:py-4">
        <section
          className="gov-surface flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-2xl px-2.5 py-2 sm:gap-2.5 sm:px-4 sm:py-2.5"
          aria-label="服务入口切换"
        >
          <div className="flex flex-wrap items-center gap-1.5" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'chat'}
              onClick={() => setActiveTab('chat')}
              className="gov-entry-tab"
            >
              <EntryIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{entryMeta.label}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'materials'}
              onClick={() => setActiveTab('materials')}
              className="gov-entry-tab"
            >
              <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>业务材料管理</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => navigate(Routes.Root)}
              className="inline-flex items-center gap-1 rounded-xl border border-[var(--gov-border)] bg-white px-3 py-2 text-xs font-semibold text-[#355474] transition hover:bg-[#eaf3fb]"
              title="返回服务大厅"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>返回大厅</span>
            </button>
            {isAdminLike && (
              <button
                type="button"
                onClick={navigateToChatList}
                className="inline-flex items-center gap-1 rounded-xl border border-[var(--gov-border)] bg-white px-3 py-2 text-xs font-semibold text-[#355474] transition hover:bg-[#eaf3fb]"
                title="返回对话列表"
              >
                <List className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">对话列表</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setHistoryOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--gov-border)] bg-white px-3 py-2 text-xs font-semibold text-[#1558a0] transition hover:bg-[#eaf3fb]"
            >
              <History className="h-3.5 w-3.5" aria-hidden="true" />
              <span>历史咨询</span>
              <span className="rounded-full bg-[#dceeff] px-1.5 py-0.5 text-[11px] font-bold text-[#1558a0]">
                {displayedHistory.length}
              </span>
            </button>
            {isAdminLike && (
              <button
                type="button"
                onClick={switchSettingVisible}
                disabled={!hasSingleChatBox}
                aria-expanded={settingVisible}
                title="问答设置"
                aria-label="问答设置"
                className="inline-flex items-center justify-center rounded-xl border border-[var(--gov-border)] bg-white p-2 text-[#476582] transition hover:bg-[#eaf3fb] hover:text-[#1558a0] disabled:opacity-50"
              >
                <Settings2 className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </section>

        {activeTab === 'chat' ? (
          <section className="gov-surface flex min-h-0 min-w-0 flex-1 flex-col overflow-clip rounded-2xl">
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[var(--gov-border)] bg-[#eaf3fb] px-3 py-2 text-xs text-[var(--gov-muted)] sm:px-4 sm:py-2.5">
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <span className="shrink-0 rounded-md bg-[#1f75cb] px-2 py-0.5 font-semibold text-white">
                  {entryMeta.label}
                </span>
                <span className="break-words">{entryMeta.shortDesc}</span>
              </div>
              {data?.name && (
                <div className="flex min-w-0 flex-wrap items-center gap-1.5 text-xs">
                  <span className="max-w-full truncate rounded-md border border-[#c4daee] bg-white px-2 py-0.5 font-medium text-[#1558a0]">
                    当前咨询：{data.name}
                  </span>
                  {data.business_type_name && (
                    <span className="shrink-0 rounded-md bg-[#dceeff] px-2 py-0.5 font-semibold text-[#1558a0]">
                      {data.business_type_name}
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className="min-h-0 flex-1">
              <SingleChatBox
                controllerRef={controllerRef}
                stopOutputMessage={stopOutputMessage}
                conversation={currentConversation}
                serviceEntry={activeEntry}
              />
            </div>
          </section>
        ) : (
          <MaterialsPanel
            prefill={{
              applicantName: data?.name,
              idCardNumber: data?.id_card_number,
            }}
          />
        )}
      </main>

      {/* 历史咨询侧边抽屉：普通用户按本账号聚合全部历史对话，管理员查看当前窗口会话 */}
      {historyOpen && (
        <div
          className="no-print fixed inset-0 z-[1200] flex justify-end bg-[#0e2a47]/45 backdrop-blur-[2px]"
          onClick={() => setHistoryOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="历史咨询记录"
        >
          <aside
            className="flex h-full w-full max-w-sm flex-col border-l border-[var(--gov-border)] bg-[var(--gov-surface-card)] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="gov-header flex items-center justify-between px-5 py-4">
              <div className="gov-bg-layer" aria-hidden="true" />
              <div className="relative z-10 min-w-0">
                <div className="text-sm font-bold text-white">历史咨询记录</div>
                <div className="mt-0.5 truncate text-xs text-blue-100">
                  {isAdminLike
                    ? `${data?.name || '人社政策咨询'} · 点击恢复完整对话`
                    : `${userInfo?.nickname || '本账号'} · 点击恢复历史对话`}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setHistoryOpen(false)}
                className="relative z-10 rounded-lg bg-white/15 p-1.5 text-white hover:bg-white/25"
                aria-label="关闭历史记录"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="border-b border-[var(--gov-border)] bg-white/70 p-3">
              <SearchInput
                onChange={handleInputChange}
                value={searchString}
                aria-label="搜索咨询记录"
              />
            </div>
            <div className="flex-1 space-y-2.5 overflow-y-auto p-4">
              {displayedHistory.length === 0 ? (
                <p className="py-12 text-center text-xs text-[var(--gov-muted)]">
                  {searchString
                    ? '未找到相关咨询记录。'
                    : '暂无历史咨询记录，发起提问后将自动保存于此。'}
                </p>
              ) : (
                displayedHistory.map((conv) => {
                  const active = conversationId === conv.id;
                  return (
                    <div
                      key={`${conv.dialog_id}-${conv.id}`}
                      className={`rounded-xl border p-3.5 transition ${
                        active
                          ? 'border-[#2979c2] bg-[#ecf5fd]'
                          : 'border-[var(--gov-border)] bg-white hover:border-[#8dbce8]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => handleHistoryItemClick(conv)}
                          aria-current={active ? 'true' : undefined}
                          className="min-w-0 flex-1 text-left"
                        >
                          <div className="truncate text-sm font-bold text-[var(--gov-text)]">
                            {conv.name || '政策咨询'}
                          </div>
                          {!isAdminLike && conv.dialog_name && (
                            <div className="mt-1 truncate text-[11px] text-[#1558a0]">
                              咨询窗口：{conv.dialog_name}
                            </div>
                          )}
                          {(conv.update_date || conv.update_time) && (
                            <div className="mt-1 flex items-center gap-1 text-[11px] text-[var(--gov-muted)]">
                              <Clock
                                className="h-3 w-3 shrink-0"
                                aria-hidden="true"
                              />
                              <span>
                                {formatHistoryDate(
                                  conv.update_date,
                                  conv.update_time,
                                )}
                              </span>
                            </div>
                          )}
                        </button>
                        <ConversationDropdown
                          conversation={conv}
                          removeTemporaryConversation={
                            removeTemporaryConversation
                          }
                        >
                          <MoreButton />
                        </ConversationDropdown>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </aside>
        </div>
      )}

      {/* 问答设置侧边抽屉（仅管理员按需呼出） */}
      {isAdminLike && settingVisible && (
        <div
          className="no-print fixed inset-0 z-[1200] flex justify-end bg-[#0e2a47]/45 backdrop-blur-[2px]"
          onClick={switchSettingVisible}
          role="dialog"
          aria-modal="true"
          aria-label="问答设置"
        >
          <div
            className="gov-surface flex h-full w-full max-w-md overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <ChatSettings switchSettingVisible={switchSettingVisible} />
          </div>
        </div>
      )}

      {embedVisible && (
        <EmbedDialog
          visible={embedVisible}
          hideModal={hideEmbedModal}
          token={id!}
          from={SharedFrom.Chat}
          beta={beta}
          isAgent={false}
        ></EmbedDialog>
      )}
    </section>
  );
}
