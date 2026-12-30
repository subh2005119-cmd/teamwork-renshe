import { BrandLogo } from '@/components/renshe/brand-logo';
import { decodeFormQrPayload } from '@/utils/form-qrcode';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  FileJson,
  FileText,
  Printer,
  ShieldCheck,
  ShieldOff,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { toast } from 'sonner';

export default function FormVerifyPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const rawParam = searchParams.get('d') || '';
  const [showEmptyFields, setShowEmptyFields] = useState(false);
  const [checkedMaterials, setCheckedMaterials] = useState<Record<number, boolean>>({});

  const decoded = useMemo(() => decodeFormQrPayload(rawParam), [rawParam]);

  const handleCopySummary = async () => {
    if (!decoded.ok) return;
    const lines = [
      `【${decoded.template.matterName} · 业务申请单核验信息】`,
      `核验流水号：${decoded.serialNo}`,
      `制式单位：${decoded.agencyTitle}（区划 ${decoded.regionCode}）`,
      `申办人：${decoded.applicantName || '未填写'}（${decoded.applicantIdentity}）`,
      `证件号码：${decoded.applicantIdCard || '未填写'}`,
      `申办时间：${decoded.applyDate || '未填写'}`,
      '',
      '—— 业务申请信息 ——',
      ...decoded.fields
        .filter((f) => f.value)
        .map((f) => `${f.label}：${f.value}`),
    ];
    if (decoded.tableRows.length > 0 && decoded.tableColumns) {
      lines.push('', '—— 申报明细 ——');
      decoded.tableRows.forEach((row) => {
        const pairs = decoded.tableColumns!
          .map((col, idx) => (row[idx] ? `${col}:${row[idx]}` : ''))
          .filter(Boolean);
        lines.push(pairs.join(' | '));
      });
    }
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      toast.success('已复制表单核验摘要到剪贴板');
    } catch {
      toast.error('复制失败，请手动长按选择复制');
    }
  };

  const handleCopyJson = async () => {
    if (!decoded.ok) return;
    const payload = {
      serialNo: decoded.serialNo,
      templateCode: decoded.template.code,
      matterName: decoded.template.matterName,
      agencyTitle: decoded.agencyTitle,
      regionCode: decoded.regionCode,
      privacyMode: decoded.privacyMode,
      checksumValid: decoded.checksumValid,
      applicant: {
        name: decoded.applicantName,
        idCard: decoded.applicantIdCard,
        identity: decoded.applicantIdentity,
        applyDate: decoded.applyDate,
      },
      fields: Object.fromEntries(
        decoded.fields.filter((f) => f.value).map((f) => [f.label, f.value]),
      ),
      ...(decoded.tableRows.length > 0
        ? {
            tableColumns: decoded.tableColumns,
            tableRows: decoded.tableRows,
          }
        : {}),
    };
    try {
      await navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
      toast.success('已复制结构化 JSON 数据');
    } catch {
      toast.error('复制失败，请检查浏览器剪贴板权限');
    }
  };

  return (
    <div className="gov-app h-full overflow-y-auto pb-10">
      <header className="gov-header no-print">
        <div className="gov-bg-layer" aria-hidden="true" />
        <div className="gov-header-inner max-w-3xl">
          <div className="flex min-w-0 items-center gap-3">
            <BrandLogo className="h-9 w-9" />
            <div className="min-w-0">
              <div className="truncate text-base font-bold text-white">
                人社业务申请单 · 电子核验
              </div>
              <div className="truncate text-xs text-blue-100">
                扫码核对填报信息与申请材料目录
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-white/30 bg-white/15 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/25"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>返回大厅</span>
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-3 pt-4 sm:px-6 sm:pt-5">
        {!decoded.ok ? (
          <div className="gov-surface rounded-2xl bg-white p-6 text-center sm:p-8">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-600">
              <AlertTriangle className="h-6 w-6" aria-hidden="true" />
            </div>
            <h1 className="mt-3 text-lg font-bold text-[var(--gov-text)]">
              未能识别核验二维码
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[var(--gov-muted)]">
              {decoded.error}
            </p>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="gov-primary-button mt-5 px-5 py-2.5 text-xs"
            >
              返回人社智能服务大厅
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {/* 顶部核验状态卡 */}
            <section className="gov-surface overflow-hidden rounded-2xl bg-white">
              <div
                className={`flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 ${
                  decoded.checksumValid
                    ? 'bg-[#ecf8f0] text-[#166534]'
                    : 'bg-amber-50 text-amber-800'
                }`}
              >
                <div className="flex items-center gap-2 text-sm font-bold">
                  {decoded.checksumValid ? (
                    <ShieldCheck className="h-5 w-5 shrink-0" aria-hidden="true" />
                  ) : (
                    <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden="true" />
                  )}
                  <span>
                    {decoded.checksumValid
                      ? '表单信息指纹核验通过'
                      : '信息指纹校验未通过（链接参数可能被修改）'}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
                  <span className="rounded-md bg-white/80 px-2 py-0.5 text-[#1558a0]">
                    {decoded.template.category} · 制式 #{decoded.template.code}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 ${
                      decoded.privacyMode === 'masked'
                        ? 'bg-[#dceeff] text-[#1558a0]'
                        : 'bg-amber-100 text-amber-900'
                    }`}
                  >
                    {decoded.privacyMode === 'masked' ? (
                      <>
                        <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                        脱敏电子回执
                      </>
                    ) : (
                      <>
                        <ShieldOff className="h-3 w-3" aria-hidden="true" />
                        完整信息核验
                      </>
                    )}
                  </span>
                </div>
              </div>

              <div className="space-y-3 p-5">
                <div>
                  <div className="text-xs font-medium text-[var(--gov-muted)]">
                    {decoded.agencyTitle}
                  </div>
                  <h1 className="mt-1 text-lg font-bold text-[var(--gov-text)] sm:text-xl">
                    {decoded.template.matterName}
                  </h1>
                </div>

                <div className="grid grid-cols-1 gap-2 rounded-xl border border-[#dce9f6] bg-[#f7fbff] p-3.5 text-xs sm:grid-cols-2">
                  <div className="break-all">
                    <span className="text-[var(--gov-muted)]">核验流水号：</span>
                    <span className="font-mono font-semibold text-[#1558a0]">
                      {decoded.serialNo}
                    </span>
                  </div>
                  <div>
                    <span className="text-[var(--gov-muted)]">行政区划代码：</span>
                    <span className="font-mono font-semibold text-[var(--gov-text)]">
                      {decoded.regionCode}
                    </span>
                  </div>
                  <div>
                    <span className="text-[var(--gov-muted)]">申办人姓名：</span>
                    <span className="font-semibold text-[var(--gov-text)]">
                      {decoded.applicantName || '未填写'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[var(--gov-muted)]">申办人身份：</span>
                    <span className="font-semibold text-[var(--gov-text)]">
                      {decoded.applicantIdentity}
                    </span>
                  </div>
                  <div>
                    <span className="text-[var(--gov-muted)]">公民身份号码：</span>
                    <span className="font-mono font-semibold text-[var(--gov-text)]">
                      {decoded.applicantIdCard || '未填写'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[var(--gov-muted)]">申办日期：</span>
                    <span className="font-mono font-semibold text-[var(--gov-text)]">
                      {decoded.applyDate || '未填写'}
                    </span>
                  </div>
                </div>

                {decoded.truncated && (
                  <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
                    <AlertTriangle
                      className="mt-0.5 h-4 w-4 shrink-0"
                      aria-hidden="true"
                    />
                    <span>
                      原申请单填报内容较长，为保证纸面二维码清晰可扫，此二维码自动保存了核心摘要项；完整明细请以纸质打印申请单为准。
                    </span>
                  </div>
                )}
              </div>
            </section>

            {/* 业务申请信息 */}
            <section className="gov-surface rounded-2xl bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--gov-border)] pb-3">
                <div className="flex items-center gap-2 text-sm font-bold text-[#1558a0]">
                  <FileText className="h-4 w-4" aria-hidden="true" />
                  <span>
                    业务申请信息（已填{' '}
                    {decoded.fields.filter((f) => f.value).length} /{' '}
                    {decoded.fields.length} 项）
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowEmptyFields((prev) => !prev)}
                  className="no-print text-xs font-medium text-[#1558a0] hover:underline"
                >
                  {showEmptyFields ? '仅看已填项' : '显示全部字段'}
                </button>
              </div>

              {decoded.fields.filter((f) => showEmptyFields || f.value).length ===
              0 ? (
                <p className="py-5 text-center text-xs text-[var(--gov-muted)]">
                  当前申请单为待手填模板，尚未在线录入具体业务字段。
                </p>
              ) : (
                <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {decoded.fields
                    .filter((f) => showEmptyFields || f.value)
                    .map((field) => (
                      <div
                        key={field.key}
                        className="rounded-xl border border-[#e3eef8] bg-[#fafdff] px-3.5 py-2.5 text-xs"
                      >
                        <div className="text-[11px] text-[var(--gov-muted)]">
                          {field.label}
                        </div>
                        <div
                          className={`mt-1 break-all text-sm font-medium ${
                            field.value
                              ? 'text-[var(--gov-text)]'
                              : 'text-[#9ca3af]'
                          }`}
                        >
                          {field.value || '（未填写）'}
                        </div>
                      </div>
                    ))}
                </div>
              )}

              {/* 明细表格（版式 B） */}
              {decoded.tableColumns && decoded.tableRows.length > 0 && (
                <div className="mt-5 space-y-2">
                  <div className="text-xs font-bold text-[#1558a0]">
                    {decoded.tableTitle || '明细信息表'}（共{' '}
                    {decoded.tableRows.length} 条记录）
                  </div>
                  <div className="overflow-x-auto rounded-xl border border-[#cfe2f3]">
                    <table className="w-full border-collapse text-center text-xs">
                      <thead>
                        <tr className="bg-[#eef6fd] text-[#1558a0]">
                          {decoded.tableColumns.map((col) => (
                            <th
                              key={col}
                              className="whitespace-nowrap border-b border-r border-[#cfe2f3] px-2.5 py-2 font-semibold last:border-r-0"
                            >
                              {col}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {decoded.tableRows.map((row, rIdx) => (
                          <tr
                            key={rIdx}
                            className="border-b border-[#e3eef8] last:border-b-0 odd:bg-white even:bg-[#fafdff]"
                          >
                            {decoded.tableColumns!.map((_, cIdx) => (
                              <td
                                key={cIdx}
                                className="whitespace-nowrap border-r border-[#e3eef8] px-2.5 py-2 text-[var(--gov-text)] last:border-r-0"
                              >
                                {row[cIdx] || '—'}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </section>

            {/* 申请材料核对清单（支持手机勾选） */}
            <section className="gov-surface rounded-2xl bg-white p-5">
              <div className="flex items-center gap-2 border-b border-[var(--gov-border)] pb-3 text-sm font-bold text-[#1558a0]">
                <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
                <span>办事材料自查清单（点击可勾选已备齐项）</span>
              </div>
              <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[#355474]">
                {decoded.template.materials.map((line, idx) => {
                  const checked = Boolean(checkedMaterials[idx]);
                  return (
                    <li key={idx}>
                      <button
                        type="button"
                        onClick={() =>
                          setCheckedMaterials((prev) => ({
                            ...prev,
                            [idx]: !prev[idx],
                          }))
                        }
                        className={`flex w-full items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-left transition ${
                          checked
                            ? 'border-[#b7dfc6] bg-[#eefaf2] text-[#166534]'
                            : 'border-[#dce9f6] bg-[#f8fbfe] hover:border-[#8dbce8]'
                        }`}
                      >
                        <CheckCircle2
                          className={`mt-0.5 h-4 w-4 shrink-0 ${
                            checked ? 'text-[#16a34a]' : 'text-[#9bb9d6]'
                          }`}
                          aria-hidden="true"
                        />
                        <span className={checked ? 'line-through opacity-80' : ''}>
                          {line}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>

            {/* 底部操作条 */}
            <section className="no-print flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-[var(--gov-border)] bg-white p-4">
              <span className="text-xs text-[var(--gov-muted)]">
                核对无误后请携带纸质申请单及原件前往窗口办理
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopySummary}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--gov-border)] bg-[#f4f9fd] px-3.5 py-2 text-xs font-semibold text-[#1558a0] hover:bg-[#dceeff]"
                >
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>复制摘要</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopyJson}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--gov-border)] bg-white px-3.5 py-2 text-xs font-semibold text-[#355474] hover:bg-[#eaf3fb]"
                >
                  <FileJson className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>复制 JSON</span>
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="gov-primary-button px-4 py-2 text-xs"
                >
                  <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>打印电子回执</span>
                </button>
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
