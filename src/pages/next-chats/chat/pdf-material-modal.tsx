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
import { buildFormQrPayload } from '@/utils/form-qrcode';
import { QRCode } from 'antd';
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

function sanitizeApplicantName(raw?: string): string {
  const name = (raw || '').trim();
  if (!name) return '';
  if (
    /(助手|咨询|问答|服务|大厅|中心|演示|测试|管理员|新对话|新咨询|平台|系统)/.test(
      name,
    )
  ) {
    return '';
  }
  return name;
}

function buildInitialFieldValues(
  template: OfficialFormTemplate,
  prefill?: FormPrefillContext,
): Record<string, string> {
  const safeName = sanitizeApplicantName(prefill?.applicantName);
  const idMeta = parseIdCardMeta(prefill?.idCardNumber);
  const phone = extractPhoneFromTexts(prefill?.conversationTexts || []);
  const today = formatTodayDate();

  const values: Record<string, string> = {};
  template.fields.forEach((field) => {
    switch (field.autoFill) {
      case 'name':
        values[field.key] = safeName;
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
    rows[0][1] = sanitizeApplicantName(prefill.applicantName);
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

  const [applicantName, setApplicantName] = useState(() =>
    sanitizeApplicantName(prefill?.applicantName),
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
  const [qrModalOpen, setQrModalOpen] = useState(false);

  const effectiveRegionCode =
    template?.defaultRegionCode || headerConfig.regionCode;

  const qrResult = useMemo(() => {
    if (!template) return null;
    return buildFormQrPayload(
      {
        template,
        agencyTitle: headerConfig.agencyTitle,
        regionCode: effectiveRegionCode,
        applicantName,
        applicantIdCard,
        applicantIdentity,
        applyDate,
        fieldValues,
        tableRows,
      },
      {
        privacyMode: 'full',
      },
    );
  }, [
    template,
    headerConfig.agencyTitle,
    effectiveRegionCode,
    applicantName,
    applicantIdCard,
    applicantIdentity,
    applyDate,
    fieldValues,
    tableRows,
  ]);

  const serialNumber = qrResult?.serialNo || '';

  const resetForm = useCallback(
    (tpl: OfficialFormTemplate) => {
      setApplicantName(sanitizeApplicantName(prefill?.applicantName));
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
      if (event.key === 'Escape') {
        if (qrModalOpen) {
          setQrModalOpen(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [template, qrModalOpen, onClose]);

  if (!template || !qrResult) return null;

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
    toast.success('已保存制式表头配置');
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
      className="fixed inset-0 z-[1200] flex items-center justify-center bg-[#0e2a47]/60 p-2 backdrop-blur-[2px] sm:p-5"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`业务申请单 ${template.matterName}`}
    >
      <div
        className="gov-print-sheet flex max-h-[95dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[var(--gov-border)] bg-[var(--gov-surface-card)] shadow-2xl sm:max-h-[94vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 顶部工具栏（打印时隐藏） */}
        <div className="gov-header no-print flex flex-wrap items-center justify-between gap-2.5 px-3.5 py-2.5 sm:gap-3 sm:px-5 sm:py-3.5">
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

          <div className="relative z-10 flex w-full flex-wrap items-center justify-end gap-2 sm:w-auto">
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
                className="min-w-0 flex-1 rounded-lg border border-white/30 bg-white/15 px-2.5 py-1.5 text-xs font-medium text-white outline-none hover:bg-white/25 sm:max-w-[15rem] sm:flex-none [&>option]:text-[#0e2a47]"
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
          <div className="no-print flex flex-wrap items-end gap-3 border-b border-[var(--gov-border)] bg-[#eef6fd] px-3.5 py-3 text-xs sm:px-5">
            <div className="w-full min-w-0 sm:min-w-[200px] sm:flex-1">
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
            <div className="w-full sm:w-32">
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
                保存配置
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
        <div className="flex-1 overflow-y-auto bg-[#d8e6f3] p-2.5 sm:p-6">
          <div className="mx-auto max-w-[780px] rounded-lg border border-[#c4daee] bg-white px-3.5 py-5 text-[#111827] shadow-md sm:px-10 sm:py-9">
            {/* 1. 官方制式表头：左徽标+可配置单位，右页码+二维码+编号 */}
            <div className="flex flex-wrap items-start justify-between gap-3 sm:flex-nowrap sm:gap-4">
              <div className="min-w-0 flex-1 space-y-1.5">
                <BrandLogo className="h-10 w-auto sm:h-11" />
                <div className="break-words text-xs font-semibold tracking-wide text-[#1f2937]">
                  {headerConfig.agencyTitle}
                </div>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1 text-[11px] text-[#374151]">
                <div className="flex items-end gap-2.5">
                  <div className="flex flex-col items-end gap-1 pb-0.5 text-right">
                    <span>第1页/总计1页</span>
                    <span className="no-print text-[10px] font-medium text-[#1558a0]">
                      点击放大扫码
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setQrModalOpen(true)}
                    title="点击放大二维码，支持手机扫码直接查看表单信息"
                    aria-label={`业务申请单核验二维码，流水号 ${serialNumber}，点击放大`}
                    className="gov-form-qr-box group relative flex shrink-0 items-center justify-center border border-[#1f2937] bg-white transition hover:border-[#1f75cb] hover:shadow-md focus-visible:outline-none"
                    style={{ width: 96, height: 96, padding: 6 }}
                  >
                    <QRCode
                      type="svg"
                      value={qrResult.qrValue}
                      size={82}
                      errorLevel={qrResult.errorLevel}
                      bordered={false}
                      color="#000000"
                      bgColor="#ffffff"
                    />
                  </button>
                </div>
                <div
                  className="font-mono tracking-wider text-[#374151]"
                  style={{ fontSize: 10, lineHeight: '14px' }}
                >
                  {serialNumber}
                </div>
              </div>
            </div>

            <h2 className="mt-2 text-center text-xl font-bold tracking-[0.2em] text-[#111827] sm:text-2xl sm:tracking-[0.25em]">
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
              <label className="inline-flex max-w-full items-center gap-1">
                <span className="shrink-0">申办人姓名：</span>
                <input
                  type="text"
                  value={applicantName}
                  onChange={(e) => setApplicantName(e.target.value)}
                  placeholder="请填写姓名"
                  className="w-32 max-w-full min-w-0 border-b border-dashed border-[#9ca3af] bg-transparent px-1 py-0.5 text-xs font-medium text-[#111827] focus:border-[#1f75cb] focus:outline-none"
                />
              </label>
              <label className="inline-flex max-w-full items-center gap-1">
                <span className="shrink-0">申办人公民身份号码：</span>
                <input
                  type="text"
                  value={applicantIdCard}
                  maxLength={18}
                  onChange={(e) => setApplicantIdCard(e.target.value)}
                  placeholder="18位身份证号"
                  className="w-40 max-w-full min-w-0 border-b border-dashed border-[#9ca3af] bg-transparent px-1 py-0.5 font-mono text-xs font-medium text-[#111827] focus:border-[#1f75cb] focus:outline-none"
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
                <div className="flex flex-wrap items-center justify-between gap-1 text-xs font-medium text-[#1f2937]">
                  <span>{template.tableTitle || '明细信息表'}</span>
                  <span className="no-print text-[11px] font-normal text-[#476582] sm:hidden">
                    左右滑动查看全部列
                  </span>
                </div>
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

        {/* 底部操作条（极简：重置 + 打印，点击纸面右上角二维码即可放大扫码） */}
        <div className="no-print flex items-center justify-between gap-3 border-t border-[var(--gov-border)] bg-[var(--gov-bg-panel)] px-3.5 py-2.5 sm:px-5 sm:py-3">
          <button
            type="button"
            onClick={() => resetForm(template)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--gov-border)] bg-white px-3.5 py-2 text-xs font-semibold text-[#476582] hover:bg-[#eaf3fb]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>重置填写</span>
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="gov-primary-button px-5 py-2 text-xs"
          >
            <Printer className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>打印制式申请单</span>
          </button>
        </div>
      </div>

      {/* 极简放大扫码浮层（仅屏幕交互，打印时隐藏） */}
      {qrModalOpen && (
        <div
          className="no-print fixed inset-0 z-[1300] flex items-center justify-center bg-[#0e2a47]/65 p-4 backdrop-blur-[2px]"
          onClick={() => setQrModalOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="扫码查看申请单"
        >
          <div
            className="flex max-h-[90dvh] w-full max-w-xs flex-col overflow-hidden rounded-2xl border border-[var(--gov-border)] bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="gov-header flex shrink-0 items-center justify-between gap-2 px-4 py-3">
              <div className="gov-bg-layer" aria-hidden="true" />
              <div className="relative z-10 min-w-0">
                <div className="truncate text-sm font-bold text-white">
                  扫码查看申请单
                </div>
                <div className="truncate text-[11px] text-blue-100">
                  {template.matterName}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setQrModalOpen(false)}
                className="relative z-10 shrink-0 rounded-lg bg-white/15 p-1.5 text-white hover:bg-white/25"
                aria-label="关闭扫码浮层"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-col items-center overflow-y-auto px-5 py-6">
              <div
                className="flex items-center justify-center rounded-xl border border-[#cfe2f3] bg-white shadow-sm"
                style={{ width: 244, height: 244, padding: 12 }}
              >
                <QRCode
                  type="svg"
                  value={qrResult.qrValue}
                  size={220}
                  errorLevel={qrResult.errorLevel}
                  bordered={false}
                  color="#000000"
                  bgColor="#ffffff"
                />
              </div>
              <p className="mt-4 text-center text-xs leading-relaxed text-[var(--gov-muted)]">
                使用微信或手机相机扫码，即可查看本次申请单
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
