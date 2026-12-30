import {
  OFFICIAL_FORM_TEMPLATES,
  OfficialFormCategory,
  OfficialFormTemplate,
} from '@/data/official-form-templates';
import {
  ArrowLeft,
  ChevronRight,
  Eye,
  FileCheck2,
  Printer,
  Search,
  Table2,
} from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { FormPrefillContext, PdfMaterialModal } from './pdf-material-modal';

interface MaterialsPanelProps {
  prefill?: FormPrefillContext;
}

const DOMAIN_OPTIONS: Array<'all' | OfficialFormCategory> = [
  'all',
  '社保',
  '就业',
  '其他',
];

export function MaterialsPanel({ prefill }: MaterialsPanelProps = {}) {
  const [domain, setDomain] = useState<'all' | OfficialFormCategory>('all');
  const [keyword, setKeyword] = useState('');
  const [selectedId, setSelectedId] = useState<string>(
    OFFICIAL_FORM_TEMPLATES[0].id,
  );
  const [mobileView, setMobileView] = useState<'list' | 'detail'>('list');
  const [previewTemplate, setPreviewTemplate] =
    useState<OfficialFormTemplate | null>(null);
  const sectionRef = useRef<HTMLElement>(null);

  const filteredTemplates = useMemo(() => {
    const kw = keyword.trim().toLowerCase();
    return OFFICIAL_FORM_TEMPLATES.filter(
      (tpl) => domain === 'all' || tpl.category === domain,
    ).filter((tpl) => {
      if (!kw) return true;
      return (
        tpl.matterName.toLowerCase().includes(kw) ||
        tpl.summary.toLowerCase().includes(kw) ||
        tpl.code.toLowerCase().includes(kw) ||
        tpl.aliases.some((alias) => alias.toLowerCase().includes(kw)) ||
        tpl.materials.some((m) => m.toLowerCase().includes(kw))
      );
    });
  }, [domain, keyword]);

  const selectedTemplate = useMemo(
    () =>
      filteredTemplates.find((tpl) => tpl.id === selectedId) ||
      filteredTemplates[0] ||
      null,
    [filteredTemplates, selectedId],
  );

  const handleSelectTemplate = (tplId: string) => {
    setSelectedId(tplId);
    setMobileView('detail');
    sectionRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <section
      ref={sectionRef}
      className="flex min-h-0 flex-1 flex-col gap-3 overflow-auto sm:gap-3.5"
    >
      <div
        className={`gov-surface flex-col items-stretch justify-between gap-3 rounded-2xl bg-white p-3.5 sm:flex-row sm:items-center sm:p-4 ${
          mobileView === 'detail' ? 'hidden lg:flex' : 'flex'
        }`}
      >
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-[var(--gov-muted)]">
            模板分类：
          </span>
          {DOMAIN_OPTIONS.map((dom) => (
            <button
              key={dom}
              type="button"
              onClick={() => setDomain(dom)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                domain === dom
                  ? 'bg-[#1f75cb] text-white'
                  : 'border border-[var(--gov-border)] bg-white text-[#355474] hover:bg-[#eaf3fb]'
              }`}
            >
              {dom === 'all'
                ? `全部 (${OFFICIAL_FORM_TEMPLATES.length})`
                : `${dom}业务`}
            </button>
          ))}
        </div>
        <div className="relative sm:w-96">
          <Search
            className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#72879b]"
            aria-hidden="true"
          />
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="搜索事项名称或简称（如：灵活就业、转移、退休、4050、变更）…"
            className="w-full rounded-xl border border-[var(--gov-border)] bg-white py-2 pl-9 pr-3.5 text-sm text-[var(--gov-text)] focus:border-[#2979c2] focus:outline-none"
          />
        </div>
      </div>

      <div className="grid flex-1 grid-cols-1 gap-4 lg:grid-cols-12">
        <div
          className={`gov-surface flex-col gap-2.5 rounded-2xl bg-white p-3.5 sm:p-4 lg:col-span-5 ${
            mobileView === 'detail' ? 'hidden lg:flex' : 'flex'
          }`}
        >
          <div className="flex items-center justify-between border-b border-[var(--gov-border)] pb-2.5 text-xs font-bold text-[#1558a0]">
            <span>官方制式业务申请单（{filteredTemplates.length} 份）</span>
            <span className="font-normal text-[var(--gov-muted)]">
              按《统一制式》收录
            </span>
          </div>
          {filteredTemplates.length === 0 ? (
            <p className="py-8 text-center text-xs text-[var(--gov-muted)]">
              未找到匹配的制式申请单，请调整关键词。
            </p>
          ) : (
            <div className="space-y-2 overflow-y-auto pr-0.5">
              {filteredTemplates.map((tpl) => {
                const active = selectedTemplate?.id === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => handleSelectTemplate(tpl.id)}
                    className={`w-full rounded-xl border p-3.5 text-left transition ${
                      active
                        ? 'border-[#2979c2] bg-[#ecf5fd] shadow-sm'
                        : 'border-[#dce9f6] bg-white hover:border-[#8dbce8] hover:bg-[#f8fbfe]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-sm font-bold leading-snug text-[var(--gov-text)]">
                        {tpl.matterName}
                      </span>
                      <span className="shrink-0 rounded-md bg-[#dceeff] px-2 py-0.5 text-[11px] font-semibold text-[#1558a0]">
                        {tpl.category}
                      </span>
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1.5 text-[11px] text-[var(--gov-muted)]">
                      <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                        <span className="rounded bg-[#f1f6fb] px-1.5 py-0.5 font-mono text-[#355474]">
                          制式 #{tpl.code}
                        </span>
                        <span className="inline-flex items-center gap-0.5 rounded bg-[#f1f6fb] px-1.5 py-0.5 text-[#355474]">
                          {tpl.layout === 'table' ? (
                            <>
                              <Table2 className="h-3 w-3" aria-hidden="true" />
                              明细表版式
                            </>
                          ) : (
                            <>
                              <FileCheck2
                                className="h-3 w-3"
                                aria-hidden="true"
                              />
                              字段清单版式
                            </>
                          )}
                        </span>
                        <span className="truncate">
                          {tpl.aliases.slice(0, 3).join(' · ')}
                        </span>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-0.5 font-semibold text-[#1558a0] lg:hidden">
                        <span>查看详情</span>
                        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div
          className={`gov-surface rounded-2xl bg-white p-4 sm:p-6 lg:col-span-7 ${
            mobileView === 'list' ? 'hidden lg:block' : 'block'
          }`}
        >
          <div className="mb-3 flex items-center justify-between border-b border-[var(--gov-border)] pb-3 lg:hidden">
            <button
              type="button"
              onClick={() => setMobileView('list')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--gov-border)] bg-[#f4f9fd] px-3 py-1.5 text-xs font-semibold text-[#1558a0] hover:bg-[#dceeff]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>返回申请单列表</span>
            </button>
            <span className="text-xs text-[var(--gov-muted)]">
              共 {filteredTemplates.length} 份模板
            </span>
          </div>
          {!selectedTemplate ? (
            <div className="flex h-full items-center justify-center text-sm text-[var(--gov-muted)]">
              请在左侧选择一份制式业务申请单。
            </div>
          ) : (
            <div className="flex h-full flex-col justify-between gap-5">
              <div className="space-y-4">
                <div className="border-b border-[var(--gov-border)] pb-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-[#1f75cb] px-2.5 py-0.5 text-xs font-semibold text-white">
                      {selectedTemplate.category} · 制式 #{selectedTemplate.code}
                    </span>
                    <span className="rounded-md bg-[#eaf3fb] px-2.5 py-0.5 text-xs font-semibold text-[#1558a0]">
                      {selectedTemplate.layout === 'table'
                        ? '变更/人员明细表版式'
                        : '标准字段清单版式'}
                    </span>
                  </div>
                  <h2 className="mt-2.5 text-xl font-bold text-[var(--gov-text)]">
                    {selectedTemplate.matterName} - 业务申请单
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-[var(--gov-muted)]">
                    {selectedTemplate.summary}
                  </p>
                </div>

                <div className="rounded-xl border border-[#d6e6f5] bg-[#f7fbff] p-4">
                  <div className="text-xs font-bold text-[#1558a0]">
                    主要填报字段（共 {selectedTemplate.fields.length} 项
                    {selectedTemplate.tableColumns
                      ? ` + ${selectedTemplate.tableColumns.length} 列明细表`
                      : ''}
                    ）
                  </div>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {selectedTemplate.fields.map((field) => (
                      <span
                        key={field.key}
                        className="rounded-lg border border-[#cfe2f3] bg-white px-2.5 py-1 text-xs text-[#2c4763]"
                      >
                        {field.label}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-[#d6e6f5] bg-white p-4">
                  <div className="text-xs font-bold text-[#1558a0]">
                    官方申请材料目录
                  </div>
                  <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-[#355474]">
                    {selectedTemplate.materials.map((line, idx) => (
                      <li key={idx}>{line}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--gov-border)] pt-4">
                <span className="text-xs text-[var(--gov-muted)]">
                  打开后支持自定义制式表头单位名称、在线补填空白项并一键打印 A4 纸质单
                </span>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setPreviewTemplate(selectedTemplate)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--gov-border)] bg-[#f4f9fd] px-4 py-2.5 text-xs font-semibold text-[#1558a0] transition hover:bg-[#dceeff]"
                  >
                    <Eye className="h-4 w-4" aria-hidden="true" />
                    <span>在线预览与填报</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewTemplate(selectedTemplate)}
                    className="gov-primary-button px-5 py-2.5 text-xs"
                  >
                    <Printer className="h-4 w-4" aria-hidden="true" />
                    <span>打开打印</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <PdfMaterialModal
        template={previewTemplate}
        allTemplates={OFFICIAL_FORM_TEMPLATES}
        onSelectTemplate={(tpl) => setPreviewTemplate(tpl)}
        prefill={prefill}
        onClose={() => setPreviewTemplate(null)}
      />
    </section>
  );
}
