import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, FileDown, Printer, MessageSquare, Trash2, ShieldCheck } from 'lucide-react';
import { useDataStore } from '../stores/useDataStore';
import { useUiStore } from '../stores/useUiStore';
import { useAuthStore } from '../stores/useAuthStore';
import { exportRecordsToWord } from '../utils/wordExport';

export const AuditRecordsPage: React.FC = () => {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const { records, sessions, selectSession, deleteRecord } = useDataStore();
  const { openPrintModal, showToast } = useUiStore();

  const [keyword, setKeyword] = useState('');
  const [modeFilter, setModeFilter] = useState<'all' | 'voice' | 'calc' | 'text'>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  const isGuest = !user || user.role === 'guest';

  const filteredRecords = useMemo(() => {
    const kw = keyword.trim().toLowerCase();
    return records.filter((r) => {
      if (modeFilter !== 'all' && r.inputMode !== modeFilter) return false;
      if (!kw) return true;
      return (
        r.code.toLowerCase().includes(kw) ||
        r.question.toLowerCase().includes(kw) ||
        r.answer.toLowerCase().includes(kw) ||
        (r.citationDocNo || '').toLowerCase().includes(kw)
      );
    });
  }, [records, keyword, modeFilter]);

  const handleExportWord = async () => {
    if (!filteredRecords.length) {
      showToast('当前没有可导出的咨询记录');
      return;
    }
    setExporting(true);
    try {
      await exportRecordsToWord(filteredRecords);
      showToast(`已成功导出 ${filteredRecords.length} 条咨询记录至 Word 文档`);
    } catch {
      showToast('导出 Word 失败，请稍后重试');
    } finally {
      setExporting(false);
    }
  };

  const handleReviewChat = (sessionId: string) => {
    const exists = sessions.some((s) => s.id === sessionId);
    if (exists) {
      selectSession(sessionId);
    }
    navigate('/chat');
  };

  return (
    <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-5">
      {/* 顶部检索、筛选与导出 Word 操作栏 */}
      <section className="gov-surface rounded-2xl p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
          <div className="flex-1 relative">
            <Search className="w-4 h-4 text-[#647E9A] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="搜索咨询编号、居民问题、答复内容或官方发文字号…"
              className="w-full rounded-xl border border-[#C4DAEE] bg-white pl-10 pr-4 py-2.5 text-sm text-[#0E2A47] placeholder:text-[#7E98B3] focus:outline-none focus:border-[#2979C2]"
            />
          </div>

          <button
            type="button"
            disabled={exporting}
            onClick={handleExportWord}
            className="gov-btn px-5 py-2.5 rounded-xl bg-[#1F75CB] hover:bg-[#1558A0] text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 cursor-pointer shrink-0 disabled:opacity-60"
          >
            <FileDown className="w-4 h-4" />
            <span>{exporting ? '正在生成 Word…' : '导出 Word 汇总'}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#DCEAF6]">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { key: 'all' as const, label: `全部记录 (${records.length})` },
              {
                key: 'voice' as const,
                label: `语音提问 (${records.filter((r) => r.inputMode === 'voice').length})`,
              },
              {
                key: 'calc' as const,
                label: `含待遇测算 (${records.filter((r) => r.inputMode === 'calc').length})`,
              },
              {
                key: 'text' as const,
                label: `文字咨询 (${records.filter((r) => r.inputMode === 'text').length})`,
              },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setModeFilter(tab.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  modeFilter === tab.key
                    ? 'bg-[#1F75CB] text-white'
                    : 'bg-white text-[#355474] border border-[#C4DAEE] hover:bg-[#EAF4FD]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <span className="text-xs text-[#15803D] font-medium inline-flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5" />
            手机号、身份证号等个人隐私信息已自动隐藏保护
          </span>
        </div>
      </section>

      {/* 咨询记录列表 */}
      <section className="space-y-3.5">
        {filteredRecords.length === 0 ? (
          <div className="gov-surface rounded-2xl p-10 text-center text-sm text-[#476582]">
            未检索到符合条件的咨询记录。
          </div>
        ) : (
          filteredRecords.map((rec) => {
            const modeLabel =
              rec.inputMode === 'voice' ? '语音提问' : rec.inputMode === 'calc' ? '待遇测算' : '文字咨询';
            const topicLabel =
              rec.topic === 'medical' ? '医保服务' : rec.topic === 'job' ? '就业创业' : '社保服务';
            return (
              <article
                key={rec.id}
                className="gov-surface rounded-2xl p-4 sm:p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-[#1558A0]">{rec.code}</span>
                    <span className="px-2 py-0.5 rounded bg-[#E5F2FD] text-[#1558A0] font-semibold">
                      {topicLabel}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-white border border-[#C4DAEE] text-[#355474]">
                      {modeLabel}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D] font-semibold">
                      <ShieldCheck className="w-3 h-3" />
                      {rec.maskedPrivacyTag}
                    </span>
                  </div>
                  <span className="text-[#647E9A]">
                    {rec.stationName} · {rec.createdAt}
                  </span>
                </div>

                <div className="space-y-1.5">
                  <div className="text-sm sm:text-base font-bold text-[#0E2A47]">
                    问：{rec.question}
                  </div>
                  <div className="text-xs sm:text-sm text-[#355474] leading-relaxed">
                    答：{rec.answer}
                  </div>
                </div>

                <div className="pt-2.5 border-t border-[#DCEAF6] flex flex-wrap items-center justify-between gap-2.5">
                  <div className="text-xs text-[#476582]">
                    官方依据：
                    <span className="font-semibold text-[#1558A0]">
                      {rec.citationDocNo || '邢台市现行人社便民规则'}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openPrintModal(rec.id)}
                      className="px-3 py-1.5 rounded-lg bg-[#1F75CB] hover:bg-[#1558A0] text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>打印咨询单</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleReviewChat(rec.sessionId)}
                      className="px-3 py-1.5 rounded-lg bg-white hover:bg-[#EAF4FD] border border-[#C4DAEE] text-[#1558A0] text-xs font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>回看对话</span>
                    </button>

                    {!isGuest && (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(rec.id)}
                        className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] text-xs font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>删除</span>
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })
        )}
      </section>

      {/* 删除确认弹窗 */}
      {confirmDeleteId && (
        <div
          className="fixed inset-0 z-50 bg-[#0E2A47]/55 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setConfirmDeleteId(null)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-[#F4F9FD] border border-[#C4DAEE] p-5 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-bold text-base text-[#0E2A47]">确认删除该条咨询记录？</h3>
            <p className="text-xs sm:text-sm text-[#476582]">
              删除后该记录将从本站点咨询记录清单中移除，此操作无法撤销。
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteId(null)}
                className="px-4 py-2 rounded-xl border border-[#C4DAEE] bg-white text-sm text-[#355474] cursor-pointer"
              >
                取消
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteRecord(confirmDeleteId);
                  setConfirmDeleteId(null);
                  showToast('已删除该条咨询记录');
                }}
                className="px-4 py-2 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white text-sm font-semibold cursor-pointer"
              >
                确认删除
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
