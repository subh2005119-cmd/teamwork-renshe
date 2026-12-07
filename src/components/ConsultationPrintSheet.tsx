import React from 'react';
import { Printer, FileDown, X, ShieldCheck } from 'lucide-react';
import { useUiStore } from '../stores/useUiStore';
import { useDataStore } from '../stores/useDataStore';
import { exportRecordsToWord } from '../utils/wordExport';

export const ConsultationPrintSheet: React.FC = () => {
  const { printRecordId, closePrintModal, showToast } = useUiStore();
  const records = useDataStore((s) => s.records);
  const incrementPrintedCount = useDataStore((s) => s.incrementPrintedCount);

  if (!printRecordId) return null;

  const record = records.find((r) => r.id === printRecordId) || records[0];
  if (!record) return null;

  const handlePrint = () => {
    incrementPrintedCount();
    setTimeout(() => {
      window.print();
    }, 80);
  };

  const handleExportSingleWord = async () => {
    try {
      await exportRecordsToWord([record], `邢台社区人社咨询单_${record.code}.docx`);
      showToast('已导出该条咨询单 Word 文档');
    } catch {
      showToast('Word 文档导出失败，请稍后重试');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0E2A47]/60 backdrop-blur-xs flex items-center justify-center p-4 print:static print:bg-white print:p-0"
      onClick={closePrintModal}
    >
      <div
        className="w-full max-w-2xl rounded-2xl bg-[#F4F9FD] border border-[#C4DAEE] shadow-2xl overflow-hidden max-h-[92vh] flex flex-col print-only-sheet"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 弹窗操作栏（打印时自动隐藏） */}
        <div className="no-print gov-blue-bg px-5 py-3.5 text-white flex items-center justify-between shrink-0">
          <div className="font-bold text-sm sm:text-base">A4 社区人社便民服务咨询单预览</div>
          <button
            type="button"
            onClick={closePrintModal}
            aria-label="关闭打印预览"
            className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* A4 纸张核心区 */}
        <div className="p-6 sm:p-8 bg-white overflow-y-auto text-[#0E2A47] space-y-5">
          <div className="text-center border-b-2 border-[#1565C0] pb-4">
            <div className="text-xl sm:text-2xl font-bold tracking-wider text-[#0E2A47]">
              邢台市社区人社便民服务咨询单
            </div>
            <div className="text-xs text-[#476582] mt-1.5 flex flex-wrap items-center justify-center gap-x-5 gap-y-1">
              <span>咨询单编号：{record.code}</span>
              <span>受理站点：{record.stationName}</span>
              <span>生成时间：{record.createdAt}</span>
            </div>
          </div>

          <div className="rounded-xl border border-[#D4E4F4] bg-[#F8FBFE] p-4 space-y-3">
            <div>
              <div className="text-xs font-bold text-[#1558A0] mb-1">一、居民咨询事项</div>
              <div className="text-sm sm:text-base text-[#0E2A47] leading-relaxed">{record.question}</div>
            </div>
            <div className="border-t border-[#E2EEF8] pt-3">
              <div className="text-xs font-bold text-[#1558A0] mb-1">二、现行官方政策答复与指引</div>
              <div className="text-sm sm:text-base text-[#0E2A47] leading-relaxed whitespace-pre-line">
                {record.answer}
              </div>
            </div>
            <div className="border-t border-[#E2EEF8] pt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#476582]">
              <div>
                <span className="font-semibold text-[#1558A0]">引用官方政策依据：</span>
                {record.citationDocNo
                  ? `${record.citationTitle || ''}（${record.citationDocNo}）`
                  : '邢台市现行人社便民业务规则'}
              </div>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D] font-semibold">
                <ShieldCheck className="w-3.5 h-3.5" />
                {record.maskedPrivacyTag}
              </span>
            </div>
          </div>

          <div className="text-xs text-[#476582] leading-relaxed border-t border-dashed border-[#C4DAEE] pt-3">
            温馨提示：本咨询单仅作社区政策解答与办事准备参考，个人手机号、身份证号等敏感信息已自动隐藏保护。实际待遇核定与审批结果以人社经办机构及税务系统审核为准。咨询服务热线：12333。
          </div>
        </div>

        {/* 底部操作栏（打印时自动隐藏） */}
        <div className="no-print px-5 py-3.5 border-t border-[#D4E4F4] bg-[#EBF3FB] flex flex-wrap items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            onClick={closePrintModal}
            className="px-4 py-2 rounded-xl border border-[#C4DAEE] bg-white hover:bg-[#F7FBFF] text-sm text-[#355474] cursor-pointer"
          >
            关闭
          </button>
          <button
            type="button"
            onClick={handleExportSingleWord}
            className="px-4 py-2 rounded-xl border border-[#96C3EB] bg-[#E8F3FD] hover:bg-[#D8ECFC] text-sm font-semibold text-[#1558A0] flex items-center gap-1.5 cursor-pointer"
          >
            <FileDown className="w-4 h-4" />
            <span>导出 Word</span>
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="gov-btn px-5 py-2 rounded-xl bg-[#1F75CB] hover:bg-[#1558A0] text-white text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>立即打印咨询单</span>
          </button>
        </div>
      </div>
    </div>
  );
};
