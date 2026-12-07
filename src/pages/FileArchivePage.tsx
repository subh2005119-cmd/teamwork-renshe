import React, { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Upload, FileText, ArrowUpRight, X, CheckCircle2 } from 'lucide-react';
import { useDataStore } from '../stores/useDataStore';
import { useUiStore } from '../stores/useUiStore';
import type { TopicKey } from '../types';

function formatFileSize(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export const FileArchivePage: React.FC = () => {
  const navigate = useNavigate();
  const { files, uploadPolicyFile } = useDataStore();
  const { showToast } = useUiStore();

  const [keyword, setKeyword] = useState('');
  const [uploadOpen, setUploadOpen] = useState(false);
  const [selectedFileName, setSelectedFileName] = useState('');
  const [selectedFileSize, setSelectedFileSize] = useState('680 KB');
  const [docNo, setDocNo] = useState('');
  const [topic, setTopic] = useState<TopicKey>('social');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const filteredFiles = useMemo(() => {
    const kw = keyword.trim().toLowerCase();
    if (!kw) return files;
    return files.filter(
      (f) =>
        f.fileName.toLowerCase().includes(kw) ||
        f.docNo.toLowerCase().includes(kw) ||
        f.topicName.toLowerCase().includes(kw)
    );
  }, [files, keyword]);

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFileName(file.name);
    setSelectedFileSize(formatFileSize(file.size));
    if (!docNo) {
      const match = file.name.match(/邢[^\s_]+号/);
      if (match) setDocNo(match[0]);
    }
  };

  const handleUploadSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalName = selectedFileName.trim() || '邢台市2026年社区人社惠民政策补充通知.pdf';
    const { policy } = uploadPolicyFile({
      fileName: finalName,
      sizeText: selectedFileSize,
      docNo: docNo.trim(),
      topic,
    });
    setUploadOpen(false);
    setSelectedFileName('');
    setDocNo('');
    showToast(`文件已归档并同步解析为 ${policy.chunks} 条现行有效政策条文`);
  };

  return (
    <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-5">
      {/* 顶部检索与上传操作栏 */}
      <section className="gov-surface rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row items-stretch md:items-center gap-3">
        <div className="flex-1 relative">
          <Search className="w-4 h-4 text-[#647E9A] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="搜索官方政策文件名、发文字号或业务分类…"
            className="w-full rounded-xl border border-[#C4DAEE] bg-white pl-10 pr-4 py-2.5 text-sm text-[#0E2A47] placeholder:text-[#7E98B3] focus:outline-none focus:border-[#2979C2]"
          />
        </div>

        <button
          type="button"
          onClick={() => setUploadOpen(true)}
          className="gov-btn px-5 py-2.5 rounded-xl bg-[#1F75CB] hover:bg-[#1558A0] text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 cursor-pointer shrink-0 shadow-xs"
        >
          <Upload className="w-4 h-4" />
          <span>上传官方政策文件</span>
        </button>
      </section>

      {/* 文件归档清单 */}
      <section className="gov-surface rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 bg-[#EAF3FB] border-b border-[#D4E4F4] flex items-center justify-between">
          <span className="font-bold text-sm text-[#0E2A47]">
            已归档官方政策文件（共 {filteredFiles.length} 份）
          </span>
          <span className="text-xs text-[#476582]">支持 PDF / Word / Excel / TXT 自动入库</span>
        </div>

        <div className="divide-y divide-[#DCEAF6]">
          {filteredFiles.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#476582]">
              暂未找到匹配的政策文件，点击右上角可上传新文件。
            </div>
          ) : (
            filteredFiles.map((file) => (
              <div
                key={file.id}
                className="p-4 sm:p-5 bg-[#F4F9FD] hover:bg-white transition flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#E5F2FD] border border-[#BBD8F2] text-[#1558A0] flex items-center justify-center shrink-0">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <div className="font-bold text-sm sm:text-base text-[#0E2A47] break-all">
                      {file.fileName}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#476582]">
                      <span className="px-2 py-0.5 rounded bg-[#E5F2FD] text-[#1558A0] font-semibold">
                        {file.topicName}
                      </span>
                      <span className="font-semibold text-[#355474]">{file.docNo}</span>
                      <span>大小：{file.sizeText}</span>
                      <span>归档日期：{file.uploadedAt}</span>
                      <span className="inline-flex items-center gap-1 text-[#15803D] font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        已同步 {file.chunks} 条知识条文
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => navigate(`/knowledge?docNo=${encodeURIComponent(file.docNo)}`)}
                    className="px-3.5 py-2 rounded-xl bg-white hover:bg-[#1F75CB] text-[#1558A0] hover:text-white border border-[#BBD8F2] text-xs font-semibold flex items-center gap-1 transition cursor-pointer"
                  >
                    <span>定位知识库</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {/* 上传官方政策文件弹窗 */}
      {uploadOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#0E2A47]/55 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setUploadOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl bg-[#F4F9FD] border border-[#C4DAEE] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="gov-blue-bg px-5 py-4 text-white flex items-center justify-between">
              <div>
                <h3 className="font-bold text-base">上传官方政策文件并自动入库</h3>
                <p className="text-xs text-[#DCEEFF] mt-0.5">上传后将同步生成政策知识清单条文供问答检索</p>
              </div>
              <button
                type="button"
                onClick={() => setUploadOpen(false)}
                className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleUploadSubmit} className="p-5 space-y-4">
              <div>
                <label className="block text-xs sm:text-sm font-semibold text-[#1E3A5F] mb-1.5">
                  选择本地政策文件（PDF / Word / Excel / TXT）
                </label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.doc,.docx,.xls,.xlsx,.html,.txt"
                  onChange={handleFilePick}
                  className="hidden"
                />
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="rounded-xl border-2 border-dashed border-[#96C3EB] bg-white hover:bg-[#EAF4FD] p-5 text-center cursor-pointer transition"
                >
                  <Upload className="w-6 h-6 text-[#1F75CB] mx-auto mb-1.5" />
                  {selectedFileName ? (
                    <div className="text-sm font-semibold text-[#1558A0]">
                      已选择：{selectedFileName}（{selectedFileSize}）
                    </div>
                  ) : (
                    <div className="text-xs sm:text-sm text-[#476582]">
                      点击选择本地政策文件，或留空使用示例政策文件快速体验入库流程
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs sm:text-sm font-semibold text-[#1E3A5F] mb-1">
                    发文字号
                  </label>
                  <input
                    type="text"
                    value={docNo}
                    onChange={(e) => setDocNo(e.target.value)}
                    placeholder="如：邢人社发〔2026〕28号"
                    className="w-full rounded-xl border border-[#C4DAEE] bg-white px-3 py-2 text-sm text-[#0E2A47]"
                  />
                </div>
                <div>
                  <label className="block text-xs sm:text-sm font-semibold text-[#1E3A5F] mb-1">
                    所属业务分类
                  </label>
                  <select
                    value={topic}
                    onChange={(e) => setTopic(e.target.value as TopicKey)}
                    className="w-full rounded-xl border border-[#C4DAEE] bg-white px-3 py-2 text-sm text-[#0E2A47]"
                  >
                    <option value="social">社保服务</option>
                    <option value="medical">医保服务</option>
                    <option value="job">就业创业</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#D4E4F4]">
                <button
                  type="button"
                  onClick={() => setUploadOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#C4DAEE] bg-white text-sm text-[#355474] cursor-pointer"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="gov-btn px-5 py-2 rounded-xl bg-[#1F75CB] hover:bg-[#1558A0] text-white text-sm font-semibold cursor-pointer"
                >
                  确认上传并解析入库
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
