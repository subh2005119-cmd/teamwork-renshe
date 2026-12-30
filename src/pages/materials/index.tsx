import { Header } from '@/layouts/next-header';
import { MaterialsPanel } from '@/pages/next-chats/chat/materials-panel';
import { Routes } from '@/routes';
import { ArrowLeft, FileText } from 'lucide-react';
import { useNavigate } from 'react-router';

export default function MaterialsPage() {
  const navigate = useNavigate();

  return (
    <section className="gov-app flex h-full min-h-0 flex-col">
      <Header />
      <main className="no-print mx-auto flex min-h-0 w-full max-w-6xl flex-1 flex-col gap-3 px-3 py-3.5 sm:gap-4 sm:px-6 sm:py-5">
        <div className="gov-surface flex flex-wrap items-center justify-between gap-3 rounded-2xl px-3.5 py-3 sm:px-5 sm:py-3.5">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#dceeff] text-[#1558a0]">
              <FileText className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h1 className="text-lg font-bold text-[var(--gov-text)]">
                业务材料管理
              </h1>
              <p className="text-xs text-[var(--gov-muted)]">
                查询各项人社业务适用条件与标准申请表格，支持在线预览与打印
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate(Routes.Root)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--gov-border)] bg-white px-4 py-2 text-xs font-semibold text-[#1558a0] transition hover:bg-[#eaf3fb]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>返回大厅</span>
          </button>
        </div>

        <MaterialsPanel />
      </main>
    </section>
  );
}
