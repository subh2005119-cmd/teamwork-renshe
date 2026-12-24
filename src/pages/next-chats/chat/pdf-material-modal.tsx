import { BrandLogo } from '@/components/renshe/brand-logo';
import {
  DEFAULT_FORM_HEADER_CONFIG,
  extractPhoneFromTexts,
  formatTodayDate,
  FormHeaderConfig,
  OFFICIAL_FORM_TEMPLATES,
  OfficialFormTemplate,
  parseIdCardMeta,
  readFormHeaderConfig,
  saveFormHeaderConfig,
} from '@/data/official-form-templates';
import {
  CheckCircle2,
  FileText,
  Plus,
  Printer,
  RotateCcw,
  Settings2,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';

export interface FormPrefillContext {
  applicantName?: string;
  idCardNumber?: string;
  conversationTexts?: string[];
}

interface PdfMaterialModalProps {
  template: OfficialFormTemplate | null;
  allTemplates?: OfficialFormTemplate[];
  onSelectTemplate?: (template: OfficialFormTemplate) => void;
  prefill?: FormPrefillContext;
  onClose: () => void;
}

function buildInitialFieldValues(
  template: OfficialFormTemplate,
  prefill?: FormPrefillContext,
): Record<string, string> {
  const idMeta = parseIdCardMeta(prefill?.idCardNumber);
  const phone = extractPhoneFromTexts(prefill?.conversationTexts || []);
  const today = formatTodayDate();

  const values: Record<string, string> = {};
  template.fields.forEach((field) => {
    switch (field.autoFill) {
      case 'name':
        values[field.key] = prefill?.applicantName || '';
        break;
      case 'idCard':
        values[field.key] = prefill?.idCardNumber || '';
        break;
      case 'idType':
        values[field.key] = prefill?.idCardNumber ? '居民身份证' : '';
        break;
      case 'gender':
        values[field.key] = idMeta.gender || '';
        break;
      case 'birthDate':
        values[field.key] = idMeta.birthDate || '';
        break;
      case 'phone':
        values[field.key] = phone;
        break;
      case 'today':
        values[field.key] = today;
        break;
      default:
        values[field.key] = '';
    }
  });
  return values;
}

function buildInitialTableRows(
  template: OfficialFormTemplate,
  prefill?: FormPrefillContext,
): string[][] {
  if (!template.presetRows) return [];
  const rows = template.presetRows.map((row) => [...row]);
  if (template.id === 'form-social-80' && rows.length > 0 && prefill) {
    const idMeta = parseIdCardMeta(prefill.idCardNumber);
    const phone = extractPhoneFromTexts(prefill.conversationTexts || []);
    rows[0][1] = prefill.applicantName || '';
    rows[0][2] = idMeta.gender || '';
    rows[0][3] = prefill.idCardNumber || '';
    rows[0][7] = phone;
    rows[0][8] = formatTodayDate();
  }
  return rows;
}

export function PdfMaterialModal({
  template,
  allTemplates,
  onSelectTemplate,
  prefill,
  onClose,
}: PdfMaterialModalProps) {
  const [headerConfig, setHeaderConfig] = useState<FormHeaderConfig>(() =>
    readFormHeaderConfig(),
  );
  const [configOpen, setConfigOpen] = useState(false);
  const [draftAgency, setDraftAgency] = useState(headerConfig.agencyTitle);
  const [draftRegion, setDraftRegion] = useState(headerConfig.regionCode);

  const [applicantName, setApplicantName] = useState(
    prefill?.applicantName || '',
  );
  const [applicantIdCard, setApplicantIdCard] = useState(
    prefill?.idCardNumber || '',
  );
  const [applicantIdentity, setApplicantIdentity] = useState(
    template?.applicantIdentities[0] || '申请人本人',
  );
  const [applyDate, setApplyDate] = useState(() => formatTodayDate());
  const [fieldValues, setFieldValues] = useState<Record<string, string>>({});
  const [tableRows, setTableRows] = useState<string[][]>([]);
  const [printNotice, setPrintNotice] = useState('');

  const serialNumber = useMemo(() => {
    const d = formatTodayDate().replace(/-/g, '');
    const code = (template?.code || '001').padStart(4, '0');
    return `${headerConfig.regionCode || '130500'}${d}${code}0001`;
  }, [headerConfig.regionCode, template?.code]);

  const resetForm = useCallback(
    (tpl: OfficialFormTemplate) => {
      setApplicantName(prefill?.applicantName || '');
      setApplicantIdCard(prefill?.idCardNumber || '');
      setApplicantIdentity(tpl.applicantIdentities[0] || '申请人本人');
      setApplyDate(formatTodayDate());
      setFieldValues(buildInitialFieldValues(tpl, prefill));
      setTableRows(buildInitialTableRows(tpl, prefill));
      setPrintNotice('');
    },
    [prefill],
  );

  useEffect(() => {
    if (template) {
      resetForm(template);
    }
  }, [template, resetForm]);

  useEffect(() => {
    if (!template) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [template, onClose]);

  if (!template) return null;

  const templateChoices = allTemplates || OFFICIAL_FORM_TEMPLATES;

  const handleSaveHeaderConfig = () => {
    const next: FormHeaderConfig = {
      agencyTitle:
        draftAgency.trim() || DEFAULT_FORM_HEADER_CONFIG.agencyTitle,
      regionCode: draftRegion.trim() || DEFAULT_FORM_HEADER_CONFIG.regionCode,
    };
    setHeaderConfig(next);
    saveFormHeaderConfig(next);
    setConfigOpen(false);
    toast.success('已保存制式表头单位名称配置');
  };

  const handlePrint = () => {
    setPrintNotice('已调起浏览器打印窗口，建议选择 A4 纵向、无页眉页脚打印');
    toast.success(`正在打印《${template.matterName} - 业务申请单》`);
    setTimeout(() => window.print(), 120);
  };

  const handleAddTableRow = () => {
    if (!template.tableColumns) return;
    const nextIndex = String(tableRows.length + 1);
    const emptyRow = template.tableColumns.map((_, idx) =>
      idx === 0 ? nextIndex : '',
    );
    setTableRows((prev) => [...prev, emptyRow]);
  };

  return (
    <div
      className="fixed inset-0 z-[1200] flex items-center justify-center bg-[#0e2a47]/60 p-3 backdrop-blur-[2px] sm:p-5"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`业务申请单 ${template.matterName}`}
    >
      <div
        className="gov-print-sheet flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[var(--gov-border)] bg-[var(--gov-surface-card)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 顶部工具栏（打印时隐藏） */}
        <div className="gov-header no-print flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
          <div className="gov-bg-layer" aria-hidden="true" />
          <div className="relative z-10 flex min-w-0 items-center gap-2.5">
            <FileText
              className="h-5 w-5 shrink-0 text-white"
              aria-hidden="true"
            />
            <div className="min-w-0">
              <div className="truncate text-sm font-bold text-white">
                {template.matterName} · 业务申请单
              </div>
              <div className="mt-0.5 text-xs text-blue-100">
                标准 A4 制式模板（可直接在线补填空白项并一键打印）
              </div>
            </div>
          </div>

          <div className="relative z-10 flex flex-wrap items-center gap-2">
            {onSelectTemplate && templateChoices.length > 1 && (
              <select
                aria-label="切换制式表格模板"
                value={template.id}
                onChange={(e) => {
                  const found = templateChoices.find(
                    (item) => item.id === e.target.value,
                  );
                  if (found) onSelectTemplate(found);
                }}
                className="max-w-[15rem] rounded-lg border border-white/30 bg-white/15 px-2.5 py-1.5 text-xs font-medium text-white outline-none hover:bg-white/25 [&>option]:text-[#0e2a47]"
              >
                {templateChoices.map((item) => (
                  <option key={item.id} value={item.id}>
                    [{item.category}] {item.matterName}
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={() => {
                setDraftAgency(headerConfig.agencyTitle);
                setDraftRegion(headerConfig.regionCode);
                setConfigOpen((open) => !open);
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-white/30 bg-white/15 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-white/25"
            >
              <Settings2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>表头配置</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-white/15 p-1.5 text-white hover:bg-white/25"
              aria-label="关闭预览"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* 可配置表头单位名称面板（打印时隐藏） */}
        {configOpen && (
          <div className="no-print flex flex-wrap items-end gap-3 border-b border-[var(--gov-border)] bg-[#eef6fd] px-5 py-3 text-xs">
            <div className="min-w-[220px] flex-1">
              <label className="mb-1 block font-semibold text-[#1558a0]">
                制式表头单位名称（可自定义地市或省厅名称）
              </label>
              <input
                type="text"
                value={draftAgency}
                onChange={(e) => setDraftAgency(e.target.value)}
                placeholder="如：邢台市人力资源和社会保障局统一制式"
                className="w-full rounded-lg border border-[#b6d3ee] bg-white px-3 py-1.5 text-xs text-[#0e2a47] focus:border-[#1f75cb] focus:outline-none"
              />
            </div>
            <div className="w-36">
              <label className="mb-1 block font-semibold text-[#1558a0]">
                行政区划代码
              </label>
              <input
                type="text"
                value={draftRegion}
                onChange={(e) => setDraftRegion(e.target.value)}
                placeholder="如：130500"
                className="w-full rounded-lg border border-[#b6d3ee] bg-white px-3 py-1.5 text-xs text-[#0e2a47] focus:border-[#1f75cb] focus:outline-none"
              />
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleSaveHeaderConfig}
                className="gov-primary-button px-3.5 py-1.5 text-xs"
              >
                保存表头
              </button>
              <button
                type="button"
                onClick={() => {
                  setDraftAgency(DEFAULT_FORM_HEADER_CONFIG.agencyTitle);
                  setDraftRegion(DEFAULT_FORM_HEADER_CONFIG.regionCode);
                }}
                className="rounded-lg border border-[#c4daee] bg-white px-3 py-1.5 text-xs text-[#476582] hover:bg-[#f4f9fd]"
              >
                恢复默认
              </button>
            </div>
          </div>
        )}

        {/* A4 仿官方制式纸张主体 */}
        <div className="flex-1 overflow-y-auto bg-[#d8e6f3] p-4 sm:p-6">
          <div className="mx-auto max-w-[780px] rounded-lg border border-[#c4daee] bg-white px-6 py-7 text-[#111827] shadow-md sm:px-10 sm:py-9">
            {/* 1. 官方制式表头：左徽标+可配置单位，右页码+二维码+编号 */}
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1.5">
                <BrandLogo className="h-11 w-auto" />
                <div className="text-xs font-semibold tracking-wide text-[#1f2937]">
                  {headerConfig.agencyTitle}
                </div>
              </div>
              <div className="flex flex-col items-end gap-1 text-[11px] text-[#374151]">
                <div className="flex items-center gap-2">
                  <span>第1页/总计1页</span>
                  <svg
                    viewBox="0 0 36 36"
                    className="h-12 w-12 shrink-0 border border-[#111827] p-0.5"
                    aria-label="业务核验二维码占位"
                  >
                    <rect x="2" y="2" width="9" height="9" fill="#111827" />
                    <rect x="4" y="4" width="5" height="5" fill="#fff" />
                    <rect x="5" y="5" width="3" height="3" fill="#111827" />
                    <rect x="25" y="2" width="9" height="9" fill="#111827" />
                    <rect x="27" y="4" width="5" height="5" fill="#fff" />
                    <rect x="28" y="5" width="3" height="3" fill="#111827" />
                    <rect x="2" y="25" width="9" height="9" fill="#111827" />
                    <rect x="4" y="27" width="5" height="5" fill="#fff" />
                    <rect x="5" y="28" width="3" height="3" fill="#111827" />
                    <rect x="14" y="4" width="3" height="3" fill="#111827" />
                    <rect x="19" y="7" width="3" height="5" fill="#111827" />
                    <rect x="14" y="14" width="8" height="4" fill="#111827" />
                    <rect x="25" y="15" width="4" height="4" fill="#111827" />
                    <rect x="14" y="21" width="4" height="6" fill="#111827" />
                    <rect x="21" y="22" width="5" height="4" fill="#111827" />
                    <rect x="28" y="26" width="6" height="6" fill="#111827" />
                    <rect x="16" y="29" width="6" height="3" fill="#111827" />
                  </svg>
                </div>
                <div className="font-mono text-[10px] tracking-wider text-[#4b5563]">
                  {serialNumber}
                </div>
              </div>
            </div>

            <h2 className="mt-2 text-center text-2xl font-bold tracking-[0.25em] text-[#111827]">
              业务申请单
            </h2>

            {/* 2. 事项名称与申办人基础信息栏 */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-b-[1.5px] border-[#111827] pb-1.5 text-sm font-semibold">
              <span>事项名称：{template.matterName}</span>
              <span className="font-mono text-xs font-medium">
                行政区划代码：{template.defaultRegionCode || headerConfig.regionCode}
              </span>
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#1f2937]">
              <label className="inline-flex items-center gap-1">
                <span>申办人姓名：</span>
                <input
                  type="text"
                  value={applicantName}
                  onChange={(e) => setApplicantName(e.target.value)}
                  placeholder="请填写姓名"
                  className="w-24 border-b border-dashed border-[#9ca3af] bg-transparent px-1 py-0.5 text-xs font-medium text-[#111827] focus:border-[#1f75cb] focus:outline-none"
                />
              </label>
              <label className="inline-flex items-center gap-1">
                <span>申办人公民身份号码：</span>
                <input
                  type="text"
                  value={applicantIdCard}
                  maxLength={18}
                  onChange={(e) => setApplicantIdCard(e.target.value)}
                  placeholder="18位身份证号"
                  className="w-40 border-b border-dashed border-[#9ca3af] bg-transparent px-1 py-0.5 font-mono text-xs font-medium text-[#111827] focus:border-[#1f75cb] focus:outline-none"
                />
              </label>
              <div className="inline-flex flex-wrap items-center gap-1.5">
                <span>申办人身份：</span>
                {template.applicantIdentities.map((idOption) => {
                  const selected = applicantIdentity === idOption;
                  return (
                    <button
                      key={idOption}
                      type="button"
                      onClick={() => setApplicantIdentity(idOption)}
                      className={`rounded px-1.5 py-0.5 text-xs transition ${
                        selected
                          ? 'bg-[#e8f2fc] font-bold text-[#1558a0] underline'
                          : 'text-[#6b7280] hover:text-[#111827]'
                      }`}
                    >
                      {selected ? `☑ ${idOption}` : `☐ ${idOption}`}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. 官方灰色标题横条：业务申请信息 */}
            <div className="mt-3 bg-[#d9d9d9] py-1 text-center text-xs font-semibold tracking-wider text-[#111827]">
              业务申请信息
            </div>

            {/* 字段清单区 */}
            <div className="mt-3 grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2">
              {template.fields.map((field) => {
                const val = fieldValues[field.key] ?? '';
                const isSystem = field.source === 'system';
                return (
                  <div
                    key={field.key}
                    className="flex items-center gap-2 border-b border-[#e5e7eb] py-1 text-xs"
                  >
                    <span className="shrink-0 font-medium text-[#1f2937]">
                      {field.label}：
                    </span>
                    {field.options ? (
                      <select
                        value={val}
                        onChange={(e) =>
                          setFieldValues((prev) => ({
                            ...prev,
                            [field.key]: e.target.value,
                          }))
                        }
                        className="min-w-0 flex-1 bg-transparent py-0.5 text-xs text-[#111827] focus:outline-none"
                      >
                        <option value="">请选择</option>
                        {field.options.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        value={val}
                        onChange={(e) =>
                          setFieldValues((prev) => ({
                            ...prev,
                            [field.key]: e.target.value,
                          }))
                        }
                        placeholder={
                          field.hint
                            ? `（${field.hint}）`
                            : isSystem
                              ? '系统提取 / 窗口核验'
                              : '据实填报'
                        }
                        className="min-w-0 flex-1 bg-transparent py-0.5 text-xs text-[#111827] placeholder:text-[#9ca3af] focus:bg-[#f4f9fd] focus:outline-none"
                      />
                    )}
                  </div>
                );
              })}
            </div>

            {/* 明细表格区（版式 B：如 89 个人基本信息变更 / 80 城乡居民养老参保登记） */}
            {template.layout === 'table' && template.tableColumns && (
              <div className="mt-4 space-y-2">
                {template.tableTitle && (
                  <div className="text-xs font-medium text-[#1f2937]">
                    {template.tableTitle}
                  </div>
                )}
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse border border-[#111827] text-center text-[11px]">
                    <thead>
                      <tr className="bg-[#f3f4f6]">
                        {template.tableColumns.map((col) => (
                          <th
                            key={col}
                            className="border border-[#111827] px-1.5 py-1.5 font-semibold text-[#111827]"
                          >
                            {col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {tableRows.map((row, rIdx) => (
                        <tr key={rIdx}>
                          {row.map((cell, cIdx) => (
                            <td
                              key={cIdx}
                              className="border border-[#111827] p-0.5"
                            >
                              {cIdx === 0 ? (
                                <span className="inline-block px-1 py-0.5 font-medium">
                                  {cell}
                                </span>
                              ) : (
                                <input
                                  type="text"
                                  value={cell}
                                  onChange={(e) => {
                                    const nextVal = e.target.value;
                                    setTableRows((prev) =>
                                      prev.map((r, i) =>
                                        i === rIdx
                                          ? r.map((v, j) =>
                                              j === cIdx ? nextVal : v,
                                            )
                                          : r,
                                      ),
                                    );
                                  }}
                                  className="w-full min-w-[4rem] bg-transparent px-1 py-0.5 text-center text-[11px] text-[#111827] focus:bg-[#f4f9fd] focus:outline-none"
                                />
                              )}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="no-print flex justify-end">
                  <button
                    type="button"
                    onClick={handleAddTableRow}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#c4daee] bg-[#f4f9fd] px-2.5 py-1 text-xs font-medium text-[#1558a0] hover:bg-[#dceeff]"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>新增一行</span>
                  </button>
                </div>
              </div>
            )}

            {/* 4. 官方灰底框线表：申请材料目录 */}
            <div className="mt-6">
              <table className="w-full border-collapse border border-[#111827] text-xs">
                <tbody>
                  <tr>
                    <td className="w-12 border border-[#111827] bg-[#f3f4f6] px-2 py-3 text-center font-semibold leading-5 text-[#111827]">
                      申请
                      <br />
                      材料
                      <br />
                      目录
                    </td>
                    <td className="border border-[#111827] bg-[#e5e7eb]/75 p-0 align-top">
                      {template.materials.map((line, idx) => (
                        <div
                          key={idx}
                          className={`px-3 py-1.5 leading-relaxed text-[#1f2937] ${
                            idx > 0 ? 'border-t border-[#9ca3af]' : ''
                          }`}
                        >
                          {line}
                        </div>
                      ))}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* 5. 底部承诺、签章与申办时间 */}
            <div className="mt-7 flex flex-wrap items-center justify-between gap-4 text-xs text-[#111827]">
              <span>承诺填报信息完整、真实、准确。</span>
              <span>{template.signatureLabel}________________</span>
              <label className="inline-flex items-center gap-1">
                <span>申办时间：</span>
                <input
                  type="text"
                  value={applyDate}
                  onChange={(e) => setApplyDate(e.target.value)}
                  className="w-24 border-b border-dashed border-[#9ca3af] bg-transparent text-center font-mono text-xs focus:border-[#1f75cb] focus:outline-none"
                />
              </label>
            </div>

            <div className="mt-6 text-center text-xs text-[#4b5563]">
              — 1 —
            </div>
          </div>

          {printNotice && (
            <div className="no-print mx-auto mt-4 flex max-w-[780px] items-center gap-2 rounded-xl border border-[#b7dfc6] bg-[#eefaf2] px-4 py-2.5 text-xs font-medium text-[#166534]">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{printNotice}</span>
            </div>
          )}
        </div>

        {/* 底部操作条（打印时隐藏） */}
        <div className="no-print flex flex-wrap items-center justify-between gap-3 border-t border-[var(--gov-border)] bg-[var(--gov-bg-panel)] px-5 py-3.5">
          <button
            type="button"
            onClick={() => resetForm(template)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--gov-border)] bg-white px-3.5 py-2 text-xs font-semibold text-[#476582] hover:bg-[#eaf3fb]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>恢复自动预填</span>
          </button>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[var(--gov-border)] bg-white px-4 py-2 text-xs font-semibold text-[#355474] hover:bg-[#eaf3fb]"
            >
              关闭
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="gov-primary-button px-5 py-2 text-xs"
            >
              <Printer className="h-4 w-4" aria-hidden="true" />
              <span>打印制式申请单</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
