import { BrandLogo } from '@/components/renshe/brand-logo';
import { decodeFormQrPayload } from '@/utils/form-qrcode';
import { AlertTriangle, Printer } from 'lucide-react';
import { useMemo } from 'react';
import { useSearchParams } from 'react-router';

export default function FormVerifyPage() {
  const [searchParams] = useSearchParams();
  const rawParam = searchParams.get('d') || '';
  const decoded = useMemo(() => decodeFormQrPayload(rawParam), [rawParam]);

  const displayTableRows = useMemo(() => {
    if (!decoded.ok || !decoded.tableColumns) return [];
    const colCount = decoded.tableColumns.length;
    const rows = decoded.tableRows.map((row, idx) =>
      Array.from({ length: colCount }, (_, cIdx) =>
        cIdx === 0 ? row[0] || String(idx + 1) : row[cIdx] || '',
      ),
    );
    const minRows = Math.max(3, decoded.template.presetRows?.length || 3);
    while (rows.length < minRows) {
      const idx = rows.length + 1;
      rows.push(
        Array.from({ length: colCount }, (_, cIdx) =>
          cIdx === 0 ? String(idx) : '',
        ),
      );
    }
    return rows;
  }, [decoded]);

  return (
    <div className="gov-app h-full overflow-y-auto pb-8">
      <header className="gov-header no-print">
        <div className="gov-bg-layer" aria-hidden="true" />
        <div className="gov-header-inner max-w-4xl">
          <div className="flex min-w-0 items-center gap-2.5">
            <BrandLogo className="h-8 w-8 shrink-0" />
            <div className="min-w-0">
              <div className="truncate text-sm font-bold text-white sm:text-base">
                业务申请单
              </div>
              {decoded.ok && (
                <div className="truncate text-[11px] text-blue-100">
                  {decoded.template.matterName}
                </div>
              )}
            </div>
          </div>
          {decoded.ok && (
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-white/30 bg-white/15 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/25"
            >
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              <span>打印 / 保存</span>
            </button>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-2.5 pt-3 sm:px-6 sm:pt-6">
        {!decoded.ok ? (
          <div className="gov-surface mx-auto max-w-lg rounded-2xl bg-white p-6 text-center sm:p-8">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-600">
              <AlertTriangle className="h-6 w-6" aria-hidden="true" />
            </div>
            <h1 className="mt-3 text-lg font-bold text-[var(--gov-text)]">
              未能识别申请单二维码
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[var(--gov-muted)]">
              {decoded.error}
            </p>
          </div>
        ) : (
          <div className="gov-print-sheet mx-auto max-w-[780px] rounded-lg border border-[#c4daee] bg-white px-4 py-5 text-[#111827] shadow-md sm:px-10 sm:py-9">
            {/* 1. 官方制式表头 */}
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1 space-y-1.5">
                <BrandLogo className="h-10 w-auto sm:h-11" />
                <div className="break-words text-xs font-semibold tracking-wide text-[#1f2937]">
                  {decoded.agencyTitle}
                </div>
              </div>
              <div className="shrink-0 text-right text-[11px] text-[#374151]">
                第1页/总计1页
              </div>
            </div>

            <h1 className="mt-3 text-center text-xl font-bold tracking-[0.2em] text-[#111827] sm:text-2xl sm:tracking-[0.25em]">
              业务申请单
            </h1>

            {/* 2. 事项名称与申办人基础信息栏 */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-b-[1.5px] border-[#111827] pb-1.5 text-sm font-semibold">
              <span>事项名称：{decoded.template.matterName}</span>
              <span className="font-mono text-xs font-medium">
                行政区划代码：{decoded.regionCode}
              </span>
            </div>

            <div className="mt-2.5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#1f2937]">
              <div className="inline-flex items-baseline gap-1">
                <span className="shrink-0">申办人姓名：</span>
                <span className="inline-block min-w-[5rem] border-b border-dashed border-[#9ca3af] px-1 font-medium text-[#111827]">
                  {decoded.applicantName || '\u00A0'}
                </span>
              </div>
              <div className="inline-flex max-w-full items-baseline gap-1">
                <span className="shrink-0">申办人公民身份号码：</span>
                <span className="inline-block min-w-[9rem] break-all border-b border-dashed border-[#9ca3af] px-1 font-mono font-medium text-[#111827]">
                  {decoded.applicantIdCard || '\u00A0'}
                </span>
              </div>
              <div className="inline-flex flex-wrap items-center gap-2">
                <span>申办人身份：</span>
                {decoded.template.applicantIdentities.map((idOption) => {
                  const selected = decoded.applicantIdentity === idOption;
                  return (
                    <span
                      key={idOption}
                      className={
                        selected
                          ? 'font-bold text-[#111827]'
                          : 'text-[#6b7280]'
                      }
                    >
                      {selected ? `☑ ${idOption}` : `☐ ${idOption}`}
                    </span>
                  );
                })}
              </div>
            </div>

            {/* 3. 官方灰色标题横条：业务申请信息 */}
            <div className="mt-3.5 bg-[#d9d9d9] py-1 text-center text-xs font-semibold tracking-wider text-[#111827]">
              业务申请信息
            </div>

            {/* 完整保留全部模板字段 */}
            <div className="mt-3 grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2">
              {decoded.fields.map((field) => (
                <div
                  key={field.key}
                  className="flex items-baseline gap-2 border-b border-[#e5e7eb] py-1 text-xs"
                >
                  <span className="shrink-0 font-medium text-[#1f2937]">
                    {field.label}：
                  </span>
                  <span className="min-w-0 flex-1 break-words text-[#111827]">
                    {field.value || '\u00A0'}
                  </span>
                </div>
              ))}
            </div>

            {/* 明细表格区（版式 B） */}
            {decoded.template.layout === 'table' && decoded.tableColumns && (
              <div className="mt-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-1 text-xs font-medium text-[#1f2937]">
                  <span>{decoded.tableTitle || '明细信息表'}</span>
                  <span className="no-print text-[11px] font-normal text-[#476582] sm:hidden">
                    左右滑动查看全部列
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse border border-[#111827] text-center text-[11px]">
                    <thead>
                      <tr className="bg-[#f3f4f6]">
                        {decoded.tableColumns.map((col) => (
                          <th
                            key={col}
                            className="whitespace-nowrap border border-[#111827] px-2 py-1.5 font-semibold text-[#111827]"
                          >
                            {col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {displayTableRows.map((row, rIdx) => (
                        <tr key={rIdx}>
                          {row.map((cell, cIdx) => (
                            <td
                              key={cIdx}
                              className="min-w-[3.5rem] border border-[#111827] px-1.5 py-1.5 text-[#111827]"
                            >
                              {cell || '\u00A0'}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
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
                      {decoded.template.materials.map((line, idx) => (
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
              <span>{decoded.template.signatureLabel}________________</span>
              <div className="inline-flex items-baseline gap-1">
                <span>申办时间：</span>
                <span className="inline-block min-w-[5.5rem] border-b border-dashed border-[#9ca3af] text-center font-mono">
                  {decoded.applyDate || '\u00A0'}
                </span>
              </div>
            </div>

            <div className="mt-6 text-center text-xs text-[#4b5563]">— 1 —</div>
          </div>
        )}
      </main>
    </div>
  );
}
