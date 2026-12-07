import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Search, Upload, RefreshCw, ChevronDown, ChevronUp, CheckCircle2, Ban } from 'lucide-react';
import { useDataStore } from '../stores/useDataStore';
import { useUiStore } from '../stores/useUiStore';

export const KnowledgeManagePage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { policies, togglePolicyStatus } = useDataStore();
  const { showToast } = useUiStore();

  const [keyword, setKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'deprecated'>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [highlightedDocNo, setHighlightedDocNo] = useState<string | null>(null);

  // 支持从智能问答「核验政策库」或文件管理「定位知识库」携带 ?docNo= 精准跳转定位
  useEffect(() => {
    const docNo = searchParams.get('docNo');
    if (docNo) {
      setKeyword(docNo);
      setStatusFilter('all');
      setHighlightedDocNo(docNo);
      const matched = policies.find((p) => p.docNo === docNo);
      if (matched) setExpandedId(matched.id);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams, policies]);

  const filteredPolicies = useMemo(() => {
    const kw = keyword.trim().toLowerCase();
    return policies.filter((p) => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (!kw) return true;
      return (
        p.title.toLowerCase().includes(kw) ||
        p.docNo.toLowerCase().includes(kw) ||
        p.topicName.toLowerCase().includes(kw) ||
        p.summary.toLowerCase().includes(kw)
      );
    });
  }, [policies, keyword, statusFilter]);

  const handleToggle = (id: string) => {
    const updated = togglePolicyStatus(id);
    if (!updated) return;
    if (updated.status === 'deprecated') {
      showToast(`已将《${updated.docNo}》标为已作废，智能问答将不再引用该旧政策`);
    } else {
      showToast(`已恢复《${updated.docNo}》为现行有效，智能问答将实时引用`);
    }
  };

  return (
    <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-5">
      {/* 统一检索与筛选栏（取消顶部多余统计数字卡片，改为清晰搜索知识清单排版） */}
      <section className="gov-surface rounded-2xl p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
          <div className="flex-1 relative">
            <Search className="w-4 h-4 text-[#647E9A] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={keyword}
              onChange={(e) => {
                setKeyword(e.target.value);
                setHighlightedDocNo(null);
              }}
              placeholder="搜索政策知识清单：输入政策标题、发文字号（如 邢人社发〔2026〕8号）或业务分类…"
              className="w-full rounded-xl border border-[#C4DAEE] bg-white pl-10 pr-4 py-2.5 text-sm text-[#0E2A47] placeholder:text-[#7E98B3] focus:outline-none focus:border-[#2979C2]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => navigate('/files')}
              className="gov-btn px-4 py-2.5 rounded-xl bg-[#1F75CB] hover:bg-[#1558A0] text-white text-xs sm:text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>去上传政策文件</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setKeyword('');
                setStatusFilter('all');
                setHighlightedDocNo(null);
                showToast('已刷新最新政策知识清单');
              }}
              className="px-3.5 py-2.5 rounded-xl bg-white hover:bg-[#EAF4FD] border border-[#C4DAEE] text-[#1558A0] text-xs sm:text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>重置筛选</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#DCEAF6]">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { key: 'all' as const, label: `全部政策 (${policies.length})` },
              {
                key: 'active' as const,
                label: `现行有效 (${policies.filter((p) => p.status === 'active').length})`,
              },
              {
                key: 'deprecated' as const,
                label: `已作废旧政 (${policies.filter((p) => p.status === 'deprecated').length})`,
              },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  statusFilter === tab.key
                    ? 'bg-[#1F75CB] text-white'
                    : 'bg-white text-[#355474] border border-[#C4DAEE] hover:bg-[#EAF4FD]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <span className="text-xs text-[#476582]">
            提示：标为「已作废」的旧政策将在智能问答检索中自动屏蔽，确保居民只收到最新口径。
          </span>
        </div>
      </section>

      {/* 政策知识清单列表 */}
      <section className="space-y-3.5">
        {filteredPolicies.length === 0 ? (
          <div className="gov-surface rounded-2xl p-10 text-center text-sm text-[#476582]">
            未检索到符合条件的政策条文，请更换关键词或重置筛选条件。
          </div>
        ) : (
          filteredPolicies.map((pol) => {
            const isDeprecated = pol.status === 'deprecated';
            const isExpanded = expandedId === pol.id;
            const isHighlighted = highlightedDocNo && pol.docNo === highlightedDocNo;
            return (
              <article
                key={pol.id}
                className={`rounded-2xl border p-5 transition ${
                  isHighlighted
                    ? 'bg-[#EAF4FD] border-[#2979C2] ring-2 ring-[#4A9FE0]/35 shadow-md'
                    : isDeprecated
                    ? 'bg-[#EDF2F7] border-[#C6D3E1] opacity-85'
                    : 'bg-[#F4F9FD] border-[#C4DAEE] shadow-xs'
                }`}
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="space-y-2 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          isDeprecated
                            ? 'bg-[#E2E8F0] text-[#475569]'
                            : 'bg-[#DCFCE7] text-[#15803D]'
                        }`}
                      >
                        {isDeprecated ? (
                          <>
                            <Ban className="w-3.5 h-3.5" />
                            <span>已作废 · 不再引用</span>
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>现行有效</span>
                          </>
                        )}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-[#E5F2FD] text-[#1558A0] text-xs font-semibold">
                        {pol.topicName}
                      </span>
                      <span className="text-xs font-semibold text-[#355474]">{pol.docNo}</span>
                      <span className="text-xs text-[#647E9A]">
                        生效日期：{pol.effectiveDate} · 知识条文 {pol.chunks} 条
                      </span>
                    </div>

                    <h3
                      className={`text-base sm:text-lg font-bold leading-snug ${
                        isDeprecated ? 'text-[#475569] line-through' : 'text-[#0E2A47]'
                      }`}
                    >
                      {pol.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#476582] leading-relaxed">{pol.summary}</p>
                  </div>

                  <div className="flex flex-wrap lg:flex-col items-center lg:items-end gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleToggle(pol.id)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                        isDeprecated
                          ? 'bg-white hover:bg-[#DCFCE7] border-[#86EFAC] text-[#15803D]'
                          : 'bg-white hover:bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C]'
                      }`}
                    >
                      {isDeprecated ? '恢复为现行有效' : '标为已作废（不再引用）'}
                    </button>

                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : pol.id)}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold text-[#1558A0] hover:bg-[#E5F2FD] flex items-center gap-1 cursor-pointer"
                    >
                      <span>{isExpanded ? '收起正文摘录' : '查看条文摘录'}</span>
                      {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="mt-3.5 pt-3.5 border-t border-[#D4E4F4] rounded-xl bg-white/80 p-3.5 text-xs sm:text-sm text-[#1E3A5F] leading-relaxed">
                    <span className="font-semibold text-[#1558A0]">核心条文摘录：</span>
                    {pol.excerpt}
                  </div>
                )}
              </article>
            );
          })
        )}
      </section>
    </div>
  );
};
