import { CardContainer } from '@/components/card-container';
import { EmptyCardType } from '@/components/empty/constant';
import { EmptyAppCard } from '@/components/empty/empty';
import ListFilterBar from '@/components/list-filter-bar';
import {
  FilterCollection,
  FilterValue,
} from '@/components/list-filter-bar/interface';
import {
  ChatHandoff,
  readChatHandoff,
  TOPICS,
} from '@/components/renshe/topics';
import { Button } from '@/components/ui/button';
import { RAGFlowPagination } from '@/components/ui/ragflow-pagination';
import { useFetchDialogList } from '@/hooks/use-chat-request';
import { useSystemRoleAccess } from '@/hooks/use-system-role-access';
import { Routes } from '@/routes';
import businessStatsService, {
  IBusinessCategory,
} from '@/services/business-stats-service';
import { useQuery } from '@tanstack/react-query';
import { pick } from 'lodash';
import {
  ArrowLeft,
  BarChart3,
  MessageSquarePlus,
  Plus,
} from 'lucide-react';
import {
  ChangeEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate, useSearchParams } from 'react-router';
import { ChatCard } from './chat-card';
import { CreateChatDialog } from './create-chat-dialog';
import {
  CHAT_ENTRY_META,
  ChatEntryKey,
  isChatEntryKey,
} from './entry-utils';
import { useRenameChat } from './hooks/use-rename-chat';

function readSourceEntry(state: unknown): ChatEntryKey | undefined {
  if (!state || typeof state !== 'object') return undefined;
  const candidate = (state as Record<string, unknown>).entry;
  return typeof candidate === 'string' && isChatEntryKey(candidate)
    ? candidate
    : undefined;
}

export default function ChatList() {
  const { isAdminLike, loading: roleLoading } = useSystemRoleAccess();
  const [filterValue, setFilterValue] = useState<FilterValue>({});
  const selectedBusinessTypes = useMemo(() => {
    const val = filterValue.business_type;
    return Array.isArray(val) ? val : [];
  }, [filterValue]);

  const {
    data,
    loading,
    setPagination,
    pagination,
    handleInputChange,
    searchString,
  } = useFetchDialogList(selectedBusinessTypes);
  const location = useLocation();
  const navigate = useNavigate();

  const [sourceEntry, setSourceEntry] = useState<ChatEntryKey | undefined>(() =>
    readSourceEntry(location.state),
  );
  const [handoff, setHandoff] = useState<ChatHandoff>(() =>
    readChatHandoff(location.state),
  );
  const incomingEntry = readSourceEntry(location.state);
  const incoming = readChatHandoff(location.state);
  const hasIncoming = Boolean(incoming.draft || incoming.topic || incomingEntry);
  const hasHandoff = Boolean(handoff.draft || handoff.topic);
  const allowAutomaticSelection = useRef(true);
  const { t } = useTranslation();
  const {
    initialChatName,
    initialIdCard,
    initialBusinessType,
    chatRenameVisible,
    showChatRenameModal,
    hideChatRenameModal,
    onChatRenameOk,
    chatRenameLoading,
  } = useRenameChat(sourceEntry);

  const { data: categories = [] } = useQuery<IBusinessCategory[]>({
    queryKey: ['businessCategories', 'filter'],
    queryFn: () => businessStatsService.listCategories(false),
    staleTime: 30_000,
  });

  const filters: FilterCollection[] = useMemo(
    () => [
      {
        field: 'business_type',
        label: '业务类型',
        list: [
          ...categories.map((cat) => ({
            id: cat.code,
            label: cat.name,
          })),
          { id: '__uncategorized__', label: '未分类' },
        ],
      },
    ],
    [categories],
  );

  const handleFilterChange = useCallback(
    (nextValue: FilterValue) => {
      allowAutomaticSelection.current = false;
      setFilterValue(nextValue);
      setPagination({ page: 1 });
    },
    [setPagination],
  );

  const handleQuickCategoryTab = useCallback(
    (code: string) => {
      allowAutomaticSelection.current = false;
      setFilterValue({ business_type: code ? [code] : [] });
      setPagination({ page: 1 });
    },
    [setPagination],
  );

  const handlePageChange = useCallback(
    (page: number, pageSize?: number) => {
      allowAutomaticSelection.current = false;
      setPagination({ page, pageSize });
    },
    [setPagination],
  );

  const handleSearchChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      allowAutomaticSelection.current = false;
      handleInputChange(event);
    },
    [handleInputChange],
  );

  const handleShowCreateModal = useCallback(() => {
    showChatRenameModal();
  }, [showChatRenameModal]);

  const [searchParams, setSearchParams] = useSearchParams();
  const isCreate = searchParams.get('isCreate') === 'true';
  useEffect(() => {
    if (hasIncoming) {
      if (incomingEntry) setSourceEntry(incomingEntry);
      const nextHandoff = readChatHandoff(location.state);
      if (nextHandoff.draft || nextHandoff.topic) {
        setHandoff(nextHandoff);
      }
      navigate(`${location.pathname}${location.search}`, {
        replace: true,
        state: null,
      });
    }
  }, [
    hasIncoming,
    incomingEntry,
    location.pathname,
    location.search,
    location.state,
    navigate,
  ]);

  useEffect(() => {
    if (
      isAdminLike &&
      hasHandoff &&
      allowAutomaticSelection.current &&
      !hasIncoming &&
      !isCreate &&
      !loading &&
      !searchString &&
      selectedBusinessTypes.length === 0 &&
      data.total === 1 &&
      data.dialogs.length === 1
    ) {
      allowAutomaticSelection.current = false;
      navigate(`/next-chat/${data.dialogs[0].id}`, {
        replace: true,
        state: handoff,
      });
    }
  }, [
    isAdminLike,
    data.dialogs,
    data.total,
    handoff,
    hasHandoff,
    hasIncoming,
    isCreate,
    loading,
    navigate,
    searchString,
    selectedBusinessTypes.length,
  ]);

  useEffect(() => {
    if (isCreate) {
      handleShowCreateModal();
      searchParams.delete('isCreate');
      setSearchParams(searchParams);
    }
  }, [isCreate, handleShowCreateModal, searchParams, setSearchParams]);

  const hasActiveFilter =
    Boolean(searchString) || selectedBusinessTypes.length > 0;
  const activeEntryMeta = CHAT_ENTRY_META[sourceEntry || 'general'];
  const activeCategoryCode =
    selectedBusinessTypes.length === 1 ? selectedBusinessTypes[0] : '';

  if (roleLoading) {
    return (
      <div
        className="flex flex-1 items-center justify-center py-12 text-sm text-text-secondary"
        role="status"
      >
        正在加载问答入口…
      </div>
    );
  }

  // 普通用户视图（方案 B）：隐藏所有他人卡片和筛选杂项，极简留白居中突出「+ 新建聊天」大按钮
  if (!isAdminLike) {
    return (
      <section className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center gap-4 py-4 sm:gap-5 sm:py-6">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#b9d6f2] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#1558a0]">
            <span>当前入口：{activeEntryMeta.label}</span>
          </span>
          <button
            type="button"
            onClick={() => navigate(Routes.Root)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--gov-border)] bg-white px-4 py-2 text-xs font-semibold text-[#1558a0] transition hover:bg-[#eaf3fb]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>返回大厅</span>
          </button>
        </div>

        <div className="gov-surface flex flex-col items-center rounded-3xl px-5 py-10 text-center sm:px-12 sm:py-16">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#4a9fe0] to-[#1565c0] text-white shadow-md">
            <MessageSquarePlus className="h-8 w-8" aria-hidden="true" />
          </div>
          <h1 className="mt-5 text-2xl font-bold text-[var(--gov-text)] sm:text-3xl">
            {activeEntryMeta.label}
          </h1>
          <p className="mt-3 max-w-lg text-sm leading-relaxed text-[var(--gov-muted)] sm:text-base">
            {activeEntryMeta.shortDesc}。点击下方按钮填写您的基本信息和咨询业务类型，即可进入智能问答页面。
          </p>
          <button
            type="button"
            onClick={handleShowCreateModal}
            className="gov-primary-button mt-8 rounded-2xl px-10 py-4 text-base shadow-lg"
          >
            <Plus className="h-5 w-5" aria-hidden="true" />
            <span>新建聊天</span>
          </button>
          <p className="mt-5 text-xs text-[var(--gov-muted)]">
            进入问答页面后，可通过右上角「历史咨询」随时查看本账号以往的咨询记录
          </p>
        </div>

        {chatRenameVisible && (
          <CreateChatDialog
            hideModal={hideChatRenameModal}
            onOk={onChatRenameOk}
            initialName={initialChatName}
            initialIdCard={initialIdCard}
            initialBusinessType={initialBusinessType}
            loading={chatRenameLoading}
            title={initialChatName || t('chat.createChat')}
            nameLabel={
              initialChatName
                ? undefined
                : t('chat.personName', { defaultValue: '姓名' })
            }
            namePlaceholder={
              initialChatName
                ? undefined
                : t('chat.personNamePlaceholder', {
                    defaultValue: '请输入姓名',
                  })
            }
          />
        )}
      </section>
    );
  }

  // 管理员视图（组合版）：顶部大分类横栏 + 显眼「创建聊天 / 查看业务统计」双操作 + 分类聊天卡片
  return (
    <section className="flex w-full flex-1 flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--gov-text)]">
            {sourceEntry ? activeEntryMeta.label : '人社智能问答管理'}
          </h1>
          <p className="mt-1.5 text-sm text-[var(--gov-muted)]">
            按业务分类查看历史对话窗口，或直接创建新聊天进行咨询与测试。
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => navigate(Routes.Root)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--gov-border)] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#355474] transition hover:bg-[#eaf3fb]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>返回大厅</span>
          </button>
          <button
            type="button"
            onClick={() => navigate(Routes.DataManagement)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#8dbce8] bg-[#ecf5fd] px-4 py-2.5 text-sm font-semibold text-[#1558a0] transition hover:bg-[#dceeff]"
          >
            <BarChart3 className="h-4 w-4" aria-hidden="true" />
            <span>查看业务统计</span>
          </button>
          <Button
            onClick={handleShowCreateModal}
            className="gov-primary-button h-auto px-5 py-2.5 text-sm"
          >
            <Plus className="h-4 w-4" />
            {t('chat.createChat')}
          </Button>
        </div>
      </div>

      {/* 管理员大分类横栏：全部 / 社保 / 医保 / 就业 */}
      <div
        className="gov-surface flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3"
        role="tablist"
        aria-label="业务分类"
      >
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            role="tab"
            aria-selected={selectedBusinessTypes.length === 0}
            onClick={() => handleQuickCategoryTab('')}
            className="gov-entry-tab"
          >
            全部对话
          </button>
          {categories.map((cat) => (
            <button
              key={cat.code}
              type="button"
              role="tab"
              aria-selected={activeCategoryCode === cat.code}
              onClick={() => handleQuickCategoryTab(cat.code)}
              className="gov-entry-tab"
            >
              {cat.name}业务
            </button>
          ))}
        </div>
        <span className="text-xs text-[var(--gov-muted)]">
          当前共 <strong className="text-[#1558a0]">{data.total}</strong>{' '}
          个对话窗口
        </span>
      </div>

      {hasHandoff && (
        <div
          className="gov-surface flex flex-wrap items-center justify-between gap-3 rounded-xl p-4"
          role="status"
        >
          <div className="min-w-0">
            <p className="text-sm font-semibold">
              {handoff.topic ? `${TOPICS[handoff.topic].label} · ` : ''}
              请选择一个问答助手
            </p>
            <p className="mt-1 break-words text-sm text-text-secondary">
              {handoff.draft || '进入对话后可选择该专题的常见问题。'}
            </p>
          </div>
          <button
            type="button"
            className="text-sm text-text-secondary underline"
            onClick={() => {
              allowAutomaticSelection.current = false;
              setHandoff({});
            }}
          >
            取消本次问题
          </button>
        </div>
      )}
      {loading && (
        <p className="py-4 text-sm text-text-secondary" role="status">
          正在加载问答助手…
        </p>
      )}
      {!loading && data.dialogs?.length <= 0 && !hasActiveFilter && (
        <div className="gov-surface flex min-h-80 w-full items-center justify-center rounded-2xl p-4">
          <EmptyAppCard
            showIcon
            className="w-full max-w-[480px] p-6 sm:p-14"
            isSearch={false}
            type={EmptyCardType.Chat}
            onClick={() => handleShowCreateModal()}
          />
        </div>
      )}
      {(data.dialogs?.length > 0 || hasActiveFilter) && (
        <>
          <div className="gov-surface rounded-2xl p-3.5 sm:p-5">
            <ListFilterBar
              title={t('chat.chatApps')}
              icon="chats"
              onSearchChange={handleSearchChange}
              searchString={searchString}
              filters={filters}
              value={filterValue}
              onChange={handleFilterChange}
              className="mb-0"
            >
              <Button onClick={handleShowCreateModal}>
                <Plus className="h-4 w-4" />
                {t('chat.createChat')}
              </Button>
            </ListFilterBar>
          </div>
          {!loading && data.dialogs?.length <= 0 && hasActiveFilter && (
            <div className="flex min-h-64 w-full items-center justify-center">
              <EmptyAppCard
                showIcon
                className="w-full max-w-[480px] p-6 sm:p-14"
                isSearch={true}
                type={EmptyCardType.Chat}
                onClick={() => handleShowCreateModal()}
              />
            </div>
          )}
          <div className="flex-1">
            <CardContainer>
              {data.dialogs.map((x) => {
                return (
                  <ChatCard
                    key={x.id}
                    data={x}
                    showChatRenameModal={showChatRenameModal}
                    handoff={hasHandoff ? handoff : undefined}
                  ></ChatCard>
                );
              })}
            </CardContainer>
          </div>
          <div className="gov-surface rounded-2xl p-4">
            <RAGFlowPagination
              {...pick(pagination, 'current', 'pageSize')}
              total={pagination.total}
              onChange={handlePageChange}
            ></RAGFlowPagination>
          </div>
        </>
      )}
      {chatRenameVisible && (
        <CreateChatDialog
          hideModal={hideChatRenameModal}
          onOk={onChatRenameOk}
          initialName={initialChatName}
          initialIdCard={initialIdCard}
          initialBusinessType={initialBusinessType}
          loading={chatRenameLoading}
          title={initialChatName || t('chat.createChat')}
          nameLabel={
            initialChatName
              ? undefined
              : t('chat.personName', { defaultValue: '姓名' })
          }
          namePlaceholder={
            initialChatName
              ? undefined
              : t('chat.personNamePlaceholder', {
                  defaultValue: '请输入姓名',
                })
          }
        />
      )}
    </section>
  );
}
