import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ClipboardList, ArrowRight, X } from 'lucide-react';
import { useUiStore } from '../stores/useUiStore';
import { useDataStore } from '../stores/useDataStore';
import { useAuthStore } from '../stores/useAuthStore';
import { COMMUNITY_GUIDES } from '../data/topicFaqs';

export const GuideChecklistModal: React.FC = () => {
  const navigate = useNavigate();
  const { guideModalOpen, closeGuideModal, showToast } = useUiStore();
  const askQuestion = useDataStore((s) => s.askQuestion);
  const user = useAuthStore((s) => s.user);

  if (!guideModalOpen) return null;

  const handleAskGuide = (q: string, topic: 'social' | 'medical' | 'job') => {
    askQuestion({
      question: q,
      topic,
      inputMode: 'text',
      stationName: user?.stationName || '清风社区便民服务站',
    });
    closeGuideModal();
    navigate('/chat');
    showToast('已为您展开该事项的详细政策说明');
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 bg-[#0E2A47]/55 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={closeGuideModal}
    >
      <div
        className="w-full max-w-2xl rounded-2xl bg-[#F4F9FD] border border-[#C4DAEE] shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="gov-blue-bg px-5 py-4 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <ClipboardList className="w-5 h-5 text-[#BAE6FD]" />
            <div>
              <h3 className="font-bold text-base">社区常见业务办事流程与材料清单</h3>
              <p className="text-xs text-[#DCEEFF]">提前核对所需证件材料与线上/线下办理渠道，少跑冤枉路</p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeGuideModal}
            aria-label="关闭办事指引"
            className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-3.5 overflow-y-auto">
          {COMMUNITY_GUIDES.map((g) => (
            <div
              key={g.id}
              className="rounded-xl bg-white border border-[#C4DAEE] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="space-y-1.5">
                <div className="font-bold text-sm sm:text-base text-[#0E2A47]">{g.title}</div>
                <div className="text-xs sm:text-sm text-[#355474]">
                  <span className="font-semibold text-[#1558A0]">准备材料：</span>
                  {g.materials}
                </div>
                <div className="text-xs sm:text-sm text-[#476582]">
                  <span className="font-semibold text-[#1558A0]">办理渠道：</span>
                  {g.whereToGo}
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleAskGuide(g.askQuestion, g.topic)}
                className="shrink-0 px-3.5 py-2 rounded-xl bg-[#E8F3FD] hover:bg-[#1F75CB] text-[#1558A0] hover:text-white border border-[#BBD8F2] text-xs font-semibold flex items-center justify-center gap-1 transition cursor-pointer"
              >
                <span>问详情</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>

        <div className="px-5 py-3 border-t border-[#D4E4F4] bg-[#EBF3FB] flex justify-end shrink-0">
          <button
            type="button"
            onClick={closeGuideModal}
            className="px-4 py-2 rounded-xl border border-[#C4DAEE] bg-white hover:bg-[#F7FBFF] text-sm text-[#355474] cursor-pointer"
          >
            关闭
          </button>
        </div>
      </div>
    </div>
  );
};
