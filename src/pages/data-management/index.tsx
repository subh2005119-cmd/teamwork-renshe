import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { useSystemRoleAccess } from '@/hooks/use-system-role-access';
import { cn } from '@/lib/utils';
import businessStatsService, {
  IBusinessCategory,
} from '@/services/business-stats-service';
import { formatDate } from '@/utils/date';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { message } from 'antd';
import {
  BarChart3,
  Coins,
  Download,
  Edit3,
  FolderCog,
  ListChecks,
  MessageSquareText,
  Plus,
  RefreshCw,
  ShieldAlert,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

const CHART_COLORS = [
  '#38bdf8',
  '#34d399',
  '#fbbf24',
  '#a78bfa',
  '#fb7185',
  '#22d3ee',
  '#f97316',
  '#818cf8',
];

type MainTab = 'overview' | 'records' | 'categories';
type MetricMode = 'dialogs' | 'qa' | 'tokens';
type ManageSubTab = 'dialogs' | 'records';

interface ICategoryFormState {
  id?: string;
  name: string;
  code: string;
  sort_order: number;
  daily_quota: number;
  enabled: boolean;
  remark: string;
}

const formatNumber = (n?: number | null) =>
  Number(n || 0).toLocaleString('zh-CN');

const formatDateInput = (d: Date) => {
  const pad = (v: number) => String(v).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

export default function DataManagementPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { isAdminLike, loading: roleLoading } = useSystemRoleAccess();

  const [activeTab, setActiveTab] = useState<MainTab>('overview');
  const [metricMode, setMetricMode] = useState<MetricMode>('dialogs');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [trendDays, setTrendDays] = useState<number>(14);

  // Sub-tab & filters for records/dialogs management
  const [manageSubTab, setManageSubTab] = useState<ManageSubTab>('dialogs');
  const [filterCategory, setFilterCategory] = useState<string>('');
  const [searchKeywords, setSearchKeywords] = useState<string>('');
  const [dialogPage, setDialogPage] = useState<number>(1);
  const [recordPage, setRecordPage] = useState<number>(1);
  const [selectedDialogIds, setSelectedDialogIds] = useState<string[]>([]);
  const [selectedRecordIds, setSelectedRecordIds] = useState<string[]>([]);

  // Category modal state
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [categoryForm, setCategoryForm] = useState<ICategoryFormState>({
    name: '',
    code: '',
    sort_order: 10,
    daily_quota: 0,
    enabled: true,
    remark: '',
  });
  const [deleteTarget, setDeleteTarget] = useState<IBusinessCategory | null>(
    null,
  );
  const [migrateToCode, setMigrateToCode] = useState<string>('');

  const { data: allCategories = [], isFetching: categoriesLoading } = useQuery({
    queryKey: ['businessCategories', 'all'],
    queryFn: () => businessStatsService.listCategories(true),
    enabled: isAdminLike,
  });

  const {
    data: overview,
    isFetching: overviewLoading,
    refetch: refetchOverview,
  } = useQuery({
    queryKey: ['businessStatsOverview', startDate, endDate],
    queryFn: () =>
      businessStatsService.getOverview({
        start_date: startDate || undefined,
        end_date: endDate || undefined,
      }),
    enabled: isAdminLike,
  });

  const {
    data: trendData,
    isFetching: trendLoading,
    refetch: refetchTrend,
  } = useQuery({
    queryKey: ['businessStatsTrend', trendDays, startDate, endDate],
    queryFn: () =>
      businessStatsService.getTrend({
        days: trendDays,
        start_date: startDate || undefined,
        end_date: endDate || undefined,
      }),
    enabled: isAdminLike,
  });

  const {
    data: managedDialogs,
    isFetching: dialogsLoading,
    refetch: refetchDialogs,
  } = useQuery({
    queryKey: [
      'businessManagedDialogs',
      dialogPage,
      filterCategory,
      searchKeywords,
    ],
    queryFn: () =>
      businessStatsService.listDialogs({
        page: dialogPage,
        page_size: 15,
        business_type: filterCategory || undefined,
        keywords: searchKeywords || undefined,
      }),
    enabled:
      isAdminLike && activeTab === 'records' && manageSubTab === 'dialogs',
  });

  const {
    data: qaRecords,
    isFetching: recordsLoading,
    refetch: refetchRecords,
  } = useQuery({
    queryKey: [
      'businessQARecords',
      recordPage,
      filterCategory,
      searchKeywords,
      startDate,
      endDate,
    ],
    queryFn: () =>
      businessStatsService.listRecords({
        page: recordPage,
        page_size: 15,
        business_type: filterCategory || undefined,
        keywords: searchKeywords || undefined,
        start_date: startDate || undefined,
        end_date: endDate || undefined,
      }),
    enabled:
      isAdminLike && activeTab === 'records' && manageSubTab === 'records',
  });

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['businessCategories'] });
    queryClient.invalidateQueries({ queryKey: ['businessStatsOverview'] });
    queryClient.invalidateQueries({ queryKey: ['businessStatsTrend'] });
    queryClient.invalidateQueries({ queryKey: ['businessManagedDialogs'] });
    queryClient.invalidateQueries({ queryKey: ['businessQARecords'] });
  };

  const saveCategoryMutation = useMutation({
    mutationFn: async (form: ICategoryFormState) => {
      if (form.id) {
        return businessStatsService.updateCategory(form.id, {
          name: form.name,
          sort_order: form.sort_order,
          daily_quota: form.daily_quota,
          enabled: form.enabled,
          remark: form.remark,
        });
      }
      return businessStatsService.createCategory({
        name: form.name,
        code: form.code || undefined,
        sort_order: form.sort_order,
        daily_quota: form.daily_quota,
        enabled: form.enabled,
        remark: form.remark,
      });
    },
    onSuccess: (res) => {
      if (res?.code === 0) {
        message.success(categoryForm.id ? '业务类型已更新' : '业务类型已新增');
        setCategoryModalOpen(false);
        invalidateAll();
      } else {
        message.error(res?.message || '保存失败');
      }
    },
  });

  const toggleCategoryMutation = useMutation({
    mutationFn: ({ id, enabled }: { id: string; enabled: boolean }) =>
      businessStatsService.updateCategory(id, { enabled }),
    onSuccess: (res) => {
      if (res?.code === 0) {
        message.success('状态已更新');
        invalidateAll();
      } else {
        message.error(res?.message || '操作失败');
      }
    },
  });

  const deleteCategoryMutation = useMutation({
    mutationFn: ({ id, migrateTo }: { id: string; migrateTo?: string }) =>
      businessStatsService.deleteCategory(id, migrateTo),
    onSuccess: (res) => {
      if (res?.code === 0) {
        message.success('业务类型已删除');
        setDeleteTarget(null);
        setMigrateToCode('');
        invalidateAll();
      } else {
        message.error(res?.message || '删除失败');
      }
    },
  });

  const updateDialogCategoryMutation = useMutation({
    mutationFn: ({
      dialogId,
      businessType,
    }: {
      dialogId: string;
      businessType: string;
    }) => businessStatsService.updateDialogCategory(dialogId, businessType),
    onSuccess: (res) => {
      if (res?.code === 0) {
        message.success(
          `分类已更新（同步更新 ${res?.data?.updated_records ?? 0} 条历史问答记录）`,
        );
        invalidateAll();
      } else {
        message.error(res?.message || '更新失败');
      }
    },
  });

  const deleteDialogsMutation = useMutation({
    mutationFn: (ids: string[]) => businessStatsService.deleteDialogs(ids),
    onSuccess: (res) => {
      if (res?.code === 0) {
        message.success(
          `已清理 ${res?.data?.deleted_dialogs ?? 0} 个对话及 ${res?.data?.deleted_records ?? 0} 条问答统计`,
        );
        setSelectedDialogIds([]);
        invalidateAll();
      } else {
        message.error(res?.message || '删除失败');
      }
    },
  });

  const deleteRecordsMutation = useMutation({
    mutationFn: (ids: string[]) => businessStatsService.deleteRecords(ids),
    onSuccess: (res) => {
      if (res?.code === 0) {
        message.success(`已删除 ${res?.data?.deleted ?? 0} 条问答统计记录`);
        setSelectedRecordIds([]);
        invalidateAll();
      } else {
        message.error(res?.message || '删除失败');
      }
    },
  });

  const barChartData = useMemo(() => {
    return (overview?.by_category || []).map((item) => ({
      name: item.name,
      value:
        metricMode === 'dialogs'
          ? item.dialog_count
          : metricMode === 'qa'
            ? item.qa_count
            : item.total_tokens,
      qa_count: item.qa_count,
      total_tokens: item.total_tokens,
      dialog_count: item.dialog_count,
    }));
  }, [overview, metricMode]);

  const pieChartData = useMemo(() => {
    return barChartData.filter((item) => item.value > 0);
  }, [barChartData]);

  const trendChartData = useMemo(() => {
    return (trendData?.points || []).map((pt) =>
      metricMode === 'dialogs'
        ? pt.dialogs || { date: pt.date, total: 0 }
        : metricMode === 'qa'
          ? pt.qa
          : pt.tokens,
    );
  }, [trendData, metricMode]);

  const applyDatePreset = (days: number | null) => {
    if (days === null) {
      setStartDate('');
      setEndDate('');
      setTrendDays(14);
      return;
    }
    const end = new Date();
    const start = new Date();
    start.setDate(end.getDate() - (days - 1));
    setStartDate(formatDateInput(start));
    setEndDate(formatDateInput(end));
    setTrendDays(days);
  };

  const handleExport = async () => {
    try {
      await businessStatsService.exportCsv({
        start_date: startDate || undefined,
        end_date: endDate || undefined,
        business_type: filterCategory || undefined,
      });
      message.success('报表已开始下载');
    } catch (e: any) {
      message.error(e?.message || '导出失败');
    }
  };

  const handleRefreshAll = () => {
    refetchOverview();
    refetchTrend();
    if (activeTab === 'records') {
      if (manageSubTab === 'dialogs') refetchDialogs();
      else refetchRecords();
    }
  };

  if (roleLoading) {
    return (
      <div className="flex-1 flex items-center justify-center text-text-secondary">
        正在校验权限...
      </div>
    );
  }

  if (!isAdminLike) {
    return (
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="gov-surface max-w-md w-full rounded-2xl p-8 text-center text-text-primary space-y-4">
          <ShieldAlert className="w-12 h-12 mx-auto text-amber-600" />
          <h2 className="text-xl font-semibold">仅管理员可访问业务统计</h2>
          <p className="text-sm text-text-secondary">
            当前账号为普通用户权限，请联系系统管理员授权后再查看或管理各业务问答数据。
          </p>
          <Button onClick={() => navigate('/next-chats')}>返回智能问答</Button>
        </div>
      </div>
    );
  }

  const summary = overview?.summary;
  const activeTopCategory =
    metricMode === 'dialogs'
      ? summary?.top_dialog_category || summary?.top_category
      : summary?.top_category;

  return (
    <section className="flex flex-col flex-1 w-full rounded-2xl bg-sky-950 px-4 py-4 sm:px-6 sm:py-5 lg:px-8 lg:py-6 text-white space-y-5 sm:space-y-6">
      {/* Header bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-bold tracking-wide flex items-center gap-2.5">
            <BarChart3 className="w-6 h-6 sm:w-7 sm:h-7 shrink-0 text-sky-300" />
            人社业务统计
          </h1>
          <p className="text-sm text-white/75 mt-1">
            按时间段统计各业务类型（养老、就业、退休、医保等）的新建对话窗口数量，同时保留问答轮数、Token
            消耗、历史明细与分类配额管理
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center bg-white/10 border border-white/20 rounded-lg p-1 text-xs">
            <button
              type="button"
              onClick={() => applyDatePreset(null)}
              className={cn(
                'px-2.5 py-1 rounded-md transition-colors cursor-pointer',
                !startDate && !endDate
                  ? 'bg-sky-500 text-white font-medium'
                  : 'text-white/80 hover:text-white',
              )}
            >
              全部
            </button>
            <button
              type="button"
              onClick={() => applyDatePreset(7)}
              className={cn(
                'px-2.5 py-1 rounded-md transition-colors cursor-pointer',
                startDate && trendDays === 7
                  ? 'bg-sky-500 text-white font-medium'
                  : 'text-white/80 hover:text-white',
              )}
            >
              近7天
            </button>
            <button
              type="button"
              onClick={() => applyDatePreset(30)}
              className={cn(
                'px-2.5 py-1 rounded-md transition-colors cursor-pointer',
                startDate && trendDays === 30
                  ? 'bg-sky-500 text-white font-medium'
                  : 'text-white/80 hover:text-white',
              )}
            >
              近30天
            </button>
          </div>

          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="h-9 px-2.5 rounded-lg bg-white/10 border border-white/20 text-sm text-white outline-none"
          />
          <span className="text-white/60 text-sm">至</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="h-9 px-2.5 rounded-lg bg-white/10 border border-white/20 text-sm text-white outline-none"
          />

          <Button
            variant="secondary"
            onClick={handleRefreshAll}
            className="gap-1.5"
          >
            <RefreshCw
              className={cn(
                'w-4 h-4',
                (overviewLoading || trendLoading) && 'animate-spin',
              )}
            />
            刷新
          </Button>
          <Button onClick={handleExport} className="gap-1.5">
            <Download className="w-4 h-4" />
            导出 CSV
          </Button>
        </div>
      </div>

      {/* Summary KPI cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-xl p-5">
          <div className="flex items-center justify-between text-white/75 text-sm">
            <span>业务咨询总量（新建对话窗口）</span>
            <ListChecks className="w-5 h-5 text-emerald-300" />
          </div>
          <div className="text-3xl font-bold mt-2">
            {formatNumber(summary?.total_dialogs)}
          </div>
          <div className="text-xs text-emerald-200 mt-2">
            今日新增：{formatNumber(summary?.today_dialog_count)} 个 · 已启用{' '}
            {summary?.active_category_count ?? 0} 类
          </div>
        </div>

        <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-xl p-5">
          <div className="flex items-center justify-between text-white/75 text-sm">
            <span>问答总次数（对话轮数）</span>
            <MessageSquareText className="w-5 h-5 text-sky-300" />
          </div>
          <div className="text-3xl font-bold mt-2">
            {formatNumber(summary?.total_qa_count)}
          </div>
          <div className="text-xs text-sky-200 mt-2">
            今日新增：{formatNumber(summary?.today_qa_count)} 次
          </div>
        </div>

        <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-xl p-5">
          <div className="flex items-center justify-between text-white/75 text-sm">
            <span>总 Token 消耗</span>
            <Coins className="w-5 h-5 text-amber-300" />
          </div>
          <div className="text-3xl font-bold mt-2">
            {formatNumber(summary?.total_tokens)}
          </div>
          <div className="text-xs text-amber-200 mt-2">
            今日消耗：{formatNumber(summary?.today_tokens)} Tokens
          </div>
        </div>

        <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-xl p-5">
          <div className="flex items-center justify-between text-white/75 text-sm">
            <span>最热门业务</span>
            <TrendingUp className="w-5 h-5 text-violet-300" />
          </div>
          <div className="text-3xl font-bold mt-2 truncate">
            {activeTopCategory?.name || '暂无数据'}
          </div>
          <div className="text-xs text-violet-200 mt-2">
            {activeTopCategory
              ? metricMode === 'dialogs'
                ? `${formatNumber(activeTopCategory.dialog_count)} 个新建对话 · ${formatNumber(activeTopCategory.qa_count)} 次问答`
                : `${formatNumber(activeTopCategory.qa_count)} 次问答 · ${formatNumber(activeTopCategory.total_tokens)} Tokens`
              : '新建对话后自动统计'}
          </div>
        </div>
      </div>

      {/* Main tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/20 pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className={cn(
              'px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-medium flex items-center gap-1.5 sm:gap-2 transition-all cursor-pointer',
              activeTab === 'overview'
                ? 'bg-white text-sky-900 shadow-sm'
                : 'bg-white/10 text-white hover:bg-white/20',
            )}
          >
            <BarChart3 className="w-4 h-4 shrink-0" />
            业务统计总览
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('records')}
            className={cn(
              'px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-medium flex items-center gap-1.5 sm:gap-2 transition-all cursor-pointer',
              activeTab === 'records'
                ? 'bg-white text-sky-900 shadow-sm'
                : 'bg-white/10 text-white hover:bg-white/20',
            )}
          >
            <ListChecks className="w-4 h-4 shrink-0" />
            对话与问答明细管理
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('categories')}
            className={cn(
              'px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-medium flex items-center gap-1.5 sm:gap-2 transition-all cursor-pointer',
              activeTab === 'categories'
                ? 'bg-white text-sky-900 shadow-sm'
                : 'bg-white/10 text-white hover:bg-white/20',
            )}
          >
            <FolderCog className="w-4 h-4 shrink-0" />
            业务类型字典与配额
          </button>
        </div>

        {activeTab === 'overview' && (
          <div className="flex flex-wrap items-center gap-1 bg-white/10 border border-white/20 rounded-lg p-1 text-xs">
            <button
              type="button"
              onClick={() => setMetricMode('dialogs')}
              className={cn(
                'px-3 py-1 rounded-md transition-colors cursor-pointer',
                metricMode === 'dialogs'
                  ? 'bg-emerald-500 text-white font-medium'
                  : 'text-white/80 hover:text-white',
              )}
            >
              按业务窗口数（新建对话）
            </button>
            <button
              type="button"
              onClick={() => setMetricMode('qa')}
              className={cn(
                'px-3 py-1 rounded-md transition-colors cursor-pointer',
                metricMode === 'qa'
                  ? 'bg-sky-500 text-white font-medium'
                  : 'text-white/80 hover:text-white',
              )}
            >
              按问答次数（轮数）
            </button>
            <button
              type="button"
              onClick={() => setMetricMode('tokens')}
              className={cn(
                'px-3 py-1 rounded-md transition-colors cursor-pointer',
                metricMode === 'tokens'
                  ? 'bg-amber-500 text-white font-medium'
                  : 'text-white/80 hover:text-white',
              )}
            >
              按 Token 消耗
            </button>
          </div>
        )}
      </div>

      {/* TAB 1: Overview Charts + Category Summary Table */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="lg:col-span-2 bg-white/10 backdrop-blur-md border border-white/20 rounded-xl p-5">
              <h3 className="text-base font-semibold mb-4">
                各业务类型
                {metricMode === 'dialogs'
                  ? '新建对话窗口（个）'
                  : metricMode === 'qa'
                    ? '问答总量（次）'
                    : 'Token 消耗量'}
                分布
              </h3>
              <div className="h-[280px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={barChartData}>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="rgba(255,255,255,0.15)"
                    />
                    <XAxis dataKey="name" stroke="#e2e8f0" fontSize={12} />
                    <YAxis stroke="#e2e8f0" fontSize={12} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        border: '1px solid rgba(255,255,255,0.2)',
                        borderRadius: '8px',
                        color: '#fff',
                      }}
                    />
                    <Bar
                      dataKey="value"
                      name={
                        metricMode === 'dialogs'
                          ? '新建对话数'
                          : metricMode === 'qa'
                            ? '问答次数'
                            : 'Token 总量'
                      }
                      radius={[6, 6, 0, 0]}
                    >
                      {barChartData.map((_, idx) => (
                        <Cell
                          key={idx}
                          fill={CHART_COLORS[idx % CHART_COLORS.length]}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-xl p-5">
              <h3 className="text-base font-semibold mb-4">
                业务占比（
                {metricMode === 'dialogs'
                  ? '按新建对话数'
                  : metricMode === 'qa'
                    ? '按问答次数'
                    : '按 Token'}
                ）
              </h3>
              <div className="h-[280px] w-full flex items-center justify-center">
                {pieChartData.length === 0 ? (
                  <p className="text-sm text-white/60">暂无业务统计数据</p>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieChartData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={55}
                        outerRadius={90}
                        paddingAngle={3}
                      >
                        {pieChartData.map((_, idx) => (
                          <Cell
                            key={idx}
                            fill={CHART_COLORS[idx % CHART_COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0f172a',
                          border: '1px solid rgba(255,255,255,0.2)',
                          borderRadius: '8px',
                          color: '#fff',
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: 12, color: '#fff' }} />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          </div>

          <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-semibold">
                每日趋势（
                {metricMode === 'dialogs'
                  ? '新建对话窗口数'
                  : metricMode === 'qa'
                    ? '问答次数'
                    : 'Token 消耗'}
                ）
              </h3>
              <span className="text-xs text-white/70">
                统计区间共 {trendChartData.length} 天
              </span>
            </div>
            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendChartData}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="rgba(255,255,255,0.15)"
                  />
                  <XAxis dataKey="date" stroke="#e2e8f0" fontSize={12} />
                  <YAxis stroke="#e2e8f0" fontSize={12} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      border: '1px solid rgba(255,255,255,0.2)',
                      borderRadius: '8px',
                      color: '#fff',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Line
                    type="monotone"
                    dataKey="total"
                    name="总计"
                    stroke="#ffffff"
                    strokeWidth={2.5}
                    dot={false}
                  />
                  {(trendData?.series || []).map((s, idx) => (
                    <Line
                      key={s.code}
                      type="monotone"
                      dataKey={s.code}
                      name={s.name}
                      stroke={CHART_COLORS[idx % CHART_COLORS.length]}
                      strokeWidth={2}
                      dot={false}
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Summary table */}
          <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-xl p-4 sm:p-5 overflow-x-auto">
            <h3 className="text-base font-semibold mb-4">各业务类型汇总明细</h3>
            <table className="w-full min-w-[720px] text-sm text-left">
              <thead>
                <tr className="border-b border-white/20 text-white/75">
                  <th className="py-2.5 px-3">业务类型</th>
                  <th className="py-2.5 px-3">状态</th>
                  <th className="py-2.5 px-3">新建对话数</th>
                  <th className="py-2.5 px-3">业务占比</th>
                  <th className="py-2.5 px-3">今日新增对话</th>
                  <th className="py-2.5 px-3">问答总次数</th>
                  <th className="py-2.5 px-3">问答占比</th>
                  <th className="py-2.5 px-3">总 Token</th>
                  <th className="py-2.5 px-3">今日问答 / 每日配额</th>
                </tr>
              </thead>
              <tbody>
                {(overview?.by_category || []).map((row) => (
                  <tr
                    key={row.code}
                    className="border-b border-white/10 hover:bg-white/5"
                  >
                    <td className="py-2.5 px-3 font-medium">
                      {row.name}
                      <span className="text-xs text-white/50 ml-2">
                        {row.code}
                      </span>
                    </td>
                    <td className="py-2.5 px-3">
                      <Badge
                        variant="secondary"
                        className={
                          row.enabled
                            ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/30'
                            : 'bg-white/10 text-white/60'
                        }
                      >
                        {row.enabled ? '已启用' : '已停用/未分类'}
                      </Badge>
                    </td>
                    <td className="py-2.5 px-3 font-semibold text-emerald-200">
                      {formatNumber(row.dialog_count)}
                    </td>
                    <td className="py-2.5 px-3">{row.dialog_ratio ?? 0}%</td>
                    <td className="py-2.5 px-3">
                      {formatNumber(row.today_dialog_count)}
                    </td>
                    <td className="py-2.5 px-3 font-semibold text-sky-200">
                      {formatNumber(row.qa_count)}
                    </td>
                    <td className="py-2.5 px-3">{row.qa_ratio}%</td>
                    <td className="py-2.5 px-3 text-amber-200">
                      {formatNumber(row.total_tokens)}
                    </td>
                    <td className="py-2.5 px-3">
                      {formatNumber(row.today_qa_count)} /{' '}
                      {row.daily_quota > 0
                        ? formatNumber(row.daily_quota)
                        : '不限'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: Dialog & QA Records Management */}
      {activeTab === 'records' && (
        <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setManageSubTab('dialogs');
                  setDialogPage(1);
                }}
                className={cn(
                  'px-3.5 py-1.5 rounded-lg text-sm transition-colors cursor-pointer',
                  manageSubTab === 'dialogs'
                    ? 'bg-sky-500 text-white font-medium'
                    : 'bg-white/10 text-white/80 hover:bg-white/20',
                )}
              >
                按对话管理（改分类 / 删测试对话）
              </button>
              <button
                type="button"
                onClick={() => {
                  setManageSubTab('records');
                  setRecordPage(1);
                }}
                className={cn(
                  'px-3.5 py-1.5 rounded-lg text-sm transition-colors cursor-pointer',
                  manageSubTab === 'records'
                    ? 'bg-sky-500 text-white font-medium'
                    : 'bg-white/10 text-white/80 hover:bg-white/20',
                )}
              >
                按问答流水管理（删测试记录）
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <select
                value={filterCategory}
                onChange={(e) => {
                  setFilterCategory(e.target.value);
                  setDialogPage(1);
                  setRecordPage(1);
                }}
                className="h-9 px-3 rounded-lg bg-slate-900/70 border border-white/20 text-sm text-white outline-none"
              >
                <option value="">全部业务类型</option>
                {allCategories.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.name}
                  </option>
                ))}
                <option value="__uncategorized__">未分类</option>
              </select>

              <Input
                value={searchKeywords}
                onChange={(e) => {
                  setSearchKeywords(e.target.value);
                  setDialogPage(1);
                  setRecordPage(1);
                }}
                placeholder={
                  manageSubTab === 'dialogs'
                    ? '搜索姓名 / 身份证号...'
                    : '搜索姓名 / 身份证号 / 提问内容...'
                }
                className="w-full sm:w-60 h-9 bg-white/10 border-white/20 text-white placeholder:text-white/50"
              />

              {manageSubTab === 'dialogs' && selectedDialogIds.length > 0 && (
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() =>
                    deleteDialogsMutation.mutate(selectedDialogIds)
                  }
                  disabled={deleteDialogsMutation.isPending}
                  className="gap-1.5"
                >
                  <Trash2 className="w-4 h-4" />
                  删除选中对话 ({selectedDialogIds.length})
                </Button>
              )}

              {manageSubTab === 'records' && selectedRecordIds.length > 0 && (
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() =>
                    deleteRecordsMutation.mutate(selectedRecordIds)
                  }
                  disabled={deleteRecordsMutation.isPending}
                  className="gap-1.5"
                >
                  <Trash2 className="w-4 h-4" />
                  删除选中记录 ({selectedRecordIds.length})
                </Button>
              )}
            </div>
          </div>

          {manageSubTab === 'dialogs' ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-sm text-left">
                <thead>
                  <tr className="border-b border-white/20 text-white/75">
                    <th className="py-2.5 px-2 w-10">
                      <input
                        type="checkbox"
                        checked={
                          (managedDialogs?.items?.length || 0) > 0 &&
                          selectedDialogIds.length ===
                            (managedDialogs?.items?.length || 0)
                        }
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedDialogIds(
                              (managedDialogs?.items || []).map((d) => d.id),
                            );
                          } else {
                            setSelectedDialogIds([]);
                          }
                        }}
                      />
                    </th>
                    <th className="py-2.5 px-3">姓名 / 对话名</th>
                    <th className="py-2.5 px-3">身份证号</th>
                    <th className="py-2.5 px-3">归属业务分类（可直接修改）</th>
                    <th className="py-2.5 px-3">问答次数</th>
                    <th className="py-2.5 px-3">Token 消耗</th>
                    <th className="py-2.5 px-3">创建时间</th>
                  </tr>
                </thead>
                <tbody>
                  {dialogsLoading ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="py-8 text-center text-white/60"
                      >
                        加载中...
                      </td>
                    </tr>
                  ) : (managedDialogs?.items || []).length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="py-8 text-center text-white/60"
                      >
                        暂无对话数据
                      </td>
                    </tr>
                  ) : (
                    (managedDialogs?.items || []).map((row) => (
                      <tr
                        key={row.id}
                        className="border-b border-white/10 hover:bg-white/5"
                      >
                        <td className="py-2.5 px-2">
                          <input
                            type="checkbox"
                            checked={selectedDialogIds.includes(row.id)}
                            onChange={(e) => {
                              setSelectedDialogIds((prev) =>
                                e.target.checked
                                  ? [...prev, row.id]
                                  : prev.filter((id) => id !== row.id),
                              );
                            }}
                          />
                        </td>
                        <td className="py-2.5 px-3 font-medium">{row.name}</td>
                        <td className="py-2.5 px-3 font-mono text-xs text-white/80">
                          {row.id_card_number || '-'}
                        </td>
                        <td className="py-2.5 px-3">
                          <select
                            value={
                              row.business_type === '__uncategorized__'
                                ? ''
                                : row.business_type
                            }
                            onChange={(e) => {
                              const nextCode = e.target.value;
                              if (nextCode) {
                                updateDialogCategoryMutation.mutate({
                                  dialogId: row.id,
                                  businessType: nextCode,
                                });
                              }
                            }}
                            className="h-8 px-2.5 rounded-md bg-slate-900/70 border border-white/25 text-xs text-white outline-none"
                          >
                            <option value="" disabled>
                              未分类（请选择）
                            </option>
                            {allCategories.map((c) => (
                              <option key={c.code} value={c.code}>
                                {c.name}
                                {!c.enabled ? '（已停用）' : ''}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-2.5 px-3 text-sky-200 font-medium">
                          {formatNumber(row.qa_count)}
                        </td>
                        <td className="py-2.5 px-3 text-amber-200">
                          {formatNumber(row.total_tokens)}
                        </td>
                        <td className="py-2.5 px-3 text-xs text-white/70">
                          {formatDate(row.create_time)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>

              <div className="flex items-center justify-between pt-4 text-xs text-white/75">
                <span>共 {managedDialogs?.total ?? 0} 个对话</span>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={dialogPage <= 1}
                    onClick={() => setDialogPage((p) => Math.max(1, p - 1))}
                  >
                    上一页
                  </Button>
                  <span>第 {dialogPage} 页</span>
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={dialogPage * 15 >= (managedDialogs?.total ?? 0)}
                    onClick={() => setDialogPage((p) => p + 1)}
                  >
                    下一页
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-sm text-left">
                <thead>
                  <tr className="border-b border-white/20 text-white/75">
                    <th className="py-2.5 px-2 w-10">
                      <input
                        type="checkbox"
                        checked={
                          (qaRecords?.items?.length || 0) > 0 &&
                          selectedRecordIds.length ===
                            (qaRecords?.items?.length || 0)
                        }
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedRecordIds(
                              (qaRecords?.items || []).map((r) => r.id),
                            );
                          } else {
                            setSelectedRecordIds([]);
                          }
                        }}
                      />
                    </th>
                    <th className="py-2.5 px-3">时间</th>
                    <th className="py-2.5 px-3">业务类型</th>
                    <th className="py-2.5 px-3">姓名 / 身份证号</th>
                    <th className="py-2.5 px-3">通道</th>
                    <th className="py-2.5 px-3">提问摘要</th>
                    <th className="py-2.5 px-3">Token（入/出/总）</th>
                  </tr>
                </thead>
                <tbody>
                  {recordsLoading ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="py-8 text-center text-white/60"
                      >
                        加载中...
                      </td>
                    </tr>
                  ) : (qaRecords?.items || []).length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="py-8 text-center text-white/60"
                      >
                        暂无问答流水记录
                      </td>
                    </tr>
                  ) : (
                    (qaRecords?.items || []).map((row) => (
                      <tr
                        key={row.id}
                        className="border-b border-white/10 hover:bg-white/5"
                      >
                        <td className="py-2.5 px-2">
                          <input
                            type="checkbox"
                            checked={selectedRecordIds.includes(row.id)}
                            onChange={(e) => {
                              setSelectedRecordIds((prev) =>
                                e.target.checked
                                  ? [...prev, row.id]
                                  : prev.filter((id) => id !== row.id),
                              );
                            }}
                          />
                        </td>
                        <td className="py-2.5 px-3 text-xs text-white/75 whitespace-nowrap">
                          {formatDate(row.create_time)}
                        </td>
                        <td className="py-2.5 px-3">
                          <Badge
                            variant="secondary"
                            className="bg-sky-500/20 text-sky-100 border border-sky-300/30"
                          >
                            {row.business_type_name}
                          </Badge>
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="font-medium">
                            {row.person_name || '-'}
                          </div>
                          <div className="text-xs font-mono text-white/60">
                            {row.id_card_number || '-'}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-xs">
                          {row.channel === 'voice' ? '语音' : '文字'}
                        </td>
                        <td
                          className="py-2.5 px-3 max-w-[280px] truncate text-white/90"
                          title={row.question}
                        >
                          {row.question || '-'}
                        </td>
                        <td className="py-2.5 px-3 text-xs font-mono text-amber-200 whitespace-nowrap">
                          {row.prompt_tokens} / {row.completion_tokens} /{' '}
                          <span className="font-semibold">
                            {row.total_tokens}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>

              <div className="flex items-center justify-between pt-4 text-xs text-white/75">
                <span>共 {qaRecords?.total ?? 0} 条问答流水</span>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={recordPage <= 1}
                    onClick={() => setRecordPage((p) => Math.max(1, p - 1))}
                  >
                    上一页
                  </Button>
                  <span>第 {recordPage} 页</span>
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={recordPage * 15 >= (qaRecords?.total ?? 0)}
                    onClick={() => setRecordPage((p) => p + 1)}
                  >
                    下一页
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Business Category Dictionary & Quota Management */}
      {activeTab === 'categories' && (
        <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <h3 className="text-base font-semibold">
                业务类型字典与每日配额
              </h3>
              <p className="text-xs text-white/70 mt-0.5">
                新建对话弹窗中的业务类型列表将实时读取此处“已启用”的分类；每日配额设为
                0 表示不限制提问次数。
              </p>
            </div>
            <Button
              onClick={() => {
                setCategoryForm({
                  name: '',
                  code: '',
                  sort_order: (allCategories.length + 1) * 10,
                  daily_quota: 0,
                  enabled: true,
                  remark: '',
                });
                setCategoryModalOpen(true);
              }}
              className="gap-1.5"
            >
              <Plus className="w-4 h-4" />
              新增业务类型
            </Button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-sm text-left">
              <thead>
                <tr className="border-b border-white/20 text-white/75">
                  <th className="py-2.5 px-3">排序</th>
                  <th className="py-2.5 px-3">业务名称</th>
                  <th className="py-2.5 px-3">编码</th>
                  <th className="py-2.5 px-3">每日提问配额</th>
                  <th className="py-2.5 px-3">状态</th>
                  <th className="py-2.5 px-3">备注说明</th>
                  <th className="py-2.5 px-3 text-right">操作</th>
                </tr>
              </thead>
              <tbody>
                {categoriesLoading ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-white/60">
                      加载中...
                    </td>
                  </tr>
                ) : (
                  allCategories.map((cat) => (
                    <tr
                      key={cat.id}
                      className="border-b border-white/10 hover:bg-white/5"
                    >
                      <td className="py-2.5 px-3 text-white/70">
                        {cat.sort_order}
                      </td>
                      <td className="py-2.5 px-3 font-medium">{cat.name}</td>
                      <td className="py-2.5 px-3 font-mono text-xs text-white/75">
                        {cat.code}
                      </td>
                      <td className="py-2.5 px-3">
                        {cat.daily_quota > 0 ? (
                          <span className="text-amber-200 font-medium">
                            {cat.daily_quota} 次/天
                          </span>
                        ) : (
                          <span className="text-white/60">不限制</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3">
                        <button
                          type="button"
                          onClick={() =>
                            toggleCategoryMutation.mutate({
                              id: cat.id,
                              enabled: !cat.enabled,
                            })
                          }
                          className={cn(
                            'px-2.5 py-1 rounded-full text-xs border transition-colors cursor-pointer',
                            cat.enabled
                              ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40'
                              : 'bg-white/10 text-white/60 border-white/20',
                          )}
                        >
                          {cat.enabled ? '已启用' : '已停用'}
                        </button>
                      </td>
                      <td className="py-2.5 px-3 text-xs text-white/75 max-w-[260px] truncate">
                        {cat.remark || '-'}
                      </td>
                      <td className="py-2.5 px-3 text-right space-x-2">
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => {
                            setCategoryForm({
                              id: cat.id,
                              name: cat.name,
                              code: cat.code,
                              sort_order: cat.sort_order,
                              daily_quota: cat.daily_quota,
                              enabled: cat.enabled,
                              remark: cat.remark || '',
                            });
                            setCategoryModalOpen(true);
                          }}
                          className="gap-1"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          编辑
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => {
                            setDeleteTarget(cat);
                            setMigrateToCode('');
                          }}
                          className="gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          删除
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create / Edit Category Modal */}
      {categoryModalOpen && (
        <Dialog open onOpenChange={setCategoryModalOpen}>
          <DialogContent className="sm:max-w-[460px]">
            <DialogHeader>
              <DialogTitle>
                {categoryForm.id ? '编辑业务类型' : '新增业务类型'}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <div className="space-y-1.5">
                <label className="text-sm font-medium">业务名称 *</label>
                <Input
                  value={categoryForm.name}
                  onChange={(e) =>
                    setCategoryForm((prev) => ({
                      ...prev,
                      name: e.target.value,
                    }))
                  }
                  placeholder="例如：工伤、失业、人才服务"
                />
              </div>
              {!categoryForm.id && (
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">
                    业务编码（选填，留空自动生成）
                  </label>
                  <Input
                    value={categoryForm.code}
                    onChange={(e) =>
                      setCategoryForm((prev) => ({
                        ...prev,
                        code: e.target.value,
                      }))
                    }
                    placeholder="例如：work_injury"
                  />
                </div>
              )}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">排序权重</label>
                  <Input
                    type="number"
                    value={categoryForm.sort_order}
                    onChange={(e) =>
                      setCategoryForm((prev) => ({
                        ...prev,
                        sort_order: Number(e.target.value || 0),
                      }))
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">
                    每日提问配额（0为不限）
                  </label>
                  <Input
                    type="number"
                    min={0}
                    value={categoryForm.daily_quota}
                    onChange={(e) =>
                      setCategoryForm((prev) => ({
                        ...prev,
                        daily_quota: Math.max(0, Number(e.target.value || 0)),
                      }))
                    }
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium">备注说明</label>
                <Input
                  value={categoryForm.remark}
                  onChange={(e) =>
                    setCategoryForm((prev) => ({
                      ...prev,
                      remark: e.target.value,
                    }))
                  }
                  placeholder="可选，用于说明该业务覆盖范围"
                />
              </div>
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={categoryForm.enabled}
                  onChange={(e) =>
                    setCategoryForm((prev) => ({
                      ...prev,
                      enabled: e.target.checked,
                    }))
                  }
                />
                启用该业务类型（允许在新建对话时选择）
              </label>
            </div>
            <DialogFooter>
              <Button
                variant="secondary"
                onClick={() => setCategoryModalOpen(false)}
              >
                取消
              </Button>
              <Button
                disabled={
                  !categoryForm.name.trim() || saveCategoryMutation.isPending
                }
                onClick={() => saveCategoryMutation.mutate(categoryForm)}
              >
                保存
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* Delete Category Modal with Optional Migration */}
      {deleteTarget && (
        <Dialog open onOpenChange={() => setDeleteTarget(null)}>
          <DialogContent className="sm:max-w-[460px]">
            <DialogHeader>
              <DialogTitle>删除业务类型「{deleteTarget.name}」</DialogTitle>
            </DialogHeader>
            <div className="space-y-3 py-2 text-sm">
              <p className="text-text-secondary">
                如果该业务类型下已有历史对话或问答记录，请先选择一个目标分类进行数据迁移；或者直接点击列表中的状态按钮改为“停用”以保留历史分类。
              </p>
              <div className="space-y-1.5">
                <label className="font-medium">
                  迁移已有数据至（若无历史数据可留空）：
                </label>
                <select
                  value={migrateToCode}
                  onChange={(e) => setMigrateToCode(e.target.value)}
                  className="w-full h-9 px-3 rounded-md bg-bg-input border border-border-button text-sm"
                >
                  <option value="">不迁移（仅当无历史数据时可直接删除）</option>
                  {allCategories
                    .filter((c) => c.id !== deleteTarget.id)
                    .map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.name} ({c.code})
                      </option>
                    ))}
                </select>
              </div>
            </div>
            <DialogFooter>
              <Button variant="secondary" onClick={() => setDeleteTarget(null)}>
                取消
              </Button>
              <Button
                variant="destructive"
                disabled={deleteCategoryMutation.isPending}
                onClick={() =>
                  deleteCategoryMutation.mutate({
                    id: deleteTarget.id,
                    migrateTo: migrateToCode || undefined,
                  })
                }
              >
                确认删除
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </section>
  );
}
