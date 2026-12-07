import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mic, Search, ArrowRight } from 'lucide-react';
import {
  IconChatBadge,
  IconCalcBadge,
  IconGuideBadge,
  IconPrintBadge,
  IconSocialTopic,
  IconMedicalTopic,
  IconJobTopic,
  IconKnowledgeAdmin,
  IconFilesAdmin,
  IconRecordsAdmin,
} from '../components/ServiceIcons';
import { useAuthStore } from '../stores/useAuthStore';
import { useUiStore } from '../stores/useUiStore';
import { useDataStore } from '../stores/useDataStore';

const HOT_QUESTIONS = [
  '灵活就业养老保险怎么选档缴费？',
  '外地住院医保怎么备案直接结算？',
  '失业保险金最多能领几个月？',
  '临近退休提前多久准备什么材料？',
];

export const ServiceHubPage: React.FC = () => {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const { openVoiceModal, openCalcModal, openGuideModal, showToast } = useUiStore();
  const { askQuestion, startNewSession } = useDataStore();

  const [query, setQuery] = useState('');
  const isGuest = !user || user.role === 'guest';

  const handleQuickAsk = (text: string) => {
    const q = text.trim();
    if (!q) {
      startNewSession('social');
      navigate('/chat');
      return;
    }
    askQuestion({
      question: q,
      inputMode: 'text',
      stationName: user?.stationName || '清风社区便民服务站',
      startFresh: true,
    });
    setQuery('');
    navigate('/chat');
    showToast('已为您匹配现行官方政策并生成答复');
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleQuickAsk(query);
  };

  return (
    <div className="flex-1 flex flex-col">
      {/* 顶部政务蓝 Hero 横幅（仅截取原版背景图上沿，不压缩比例） */}
      <section className="gov-blue-bg relative overflow-hidden text-white border-t border-white/15">
        <div className="gov-bg-layer gov-bg-top-slice" />
        <div className="absolute inset-0 bg-gradient-to-b from-[#1A65B8]/40 via-[#2979C2]/25 to-[#155AA8]/55 pointer-events-none z-[1]" />

        <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10 text-center">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-wide text-white drop-shadow-xs">
            欢迎进入邢台市社区人社便民服务大厅
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-[#E4F2FF]">
            输入或语音说出您的社保、医保、就业问题，即时获得标注官方政策依据的清晰解答
          </p>

          {/* 深蓝磨砂搜索框：框内输入文字与占位提示严格为纯白色 */}
          <form onSubmit={handleSearchSubmit} className="mt-6 max-w-3xl mx-auto">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 p-2 rounded-2xl bg-[#0F4A8C]/60 border border-white/35 backdrop-blur-md shadow-lg">
              <div className="flex-1 flex items-center gap-2.5 px-3">
                <Search className="w-5 h-5 text-white/90 shrink-0" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="请输入您想咨询的人社政策问题，例如：灵活就业退休需要带什么材料？"
                  className="w-full bg-transparent py-2 text-sm sm:text-base text-white placeholder:text-white/90 focus:outline-none"
                />
              </div>
              <div className="flex items-center gap-2 justify-end px-1 sm:px-0">
                <button
                  type="button"
                  onClick={openVoiceModal}
                  className="px-3.5 py-2.5 rounded-xl bg-white/18 hover:bg-white/28 border border-white/30 text-white text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition cursor-pointer shrink-0"
                >
                  <Mic className="w-4 h-4" />
                  <span>语音提问</span>
                </button>
                <button
                  type="submit"
                  className="gov-btn px-5 py-2.5 rounded-xl bg-white hover:bg-[#EAF4FD] text-[#1558A0] text-xs sm:text-sm font-bold transition cursor-pointer shrink-0 shadow-xs"
                >
                  立即问答
                </button>
              </div>
            </div>
          </form>

          {/* 4 条常见快捷提问胶囊 */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            {HOT_QUESTIONS.map((hq) => (
              <button
                key={hq}
                type="button"
                onClick={() => handleQuickAsk(hq)}
                className="px-3 py-1.5 rounded-full bg-white/16 hover:bg-white/28 border border-white/28 text-xs text-white transition cursor-pointer backdrop-blur-xs"
              >
                {hq}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 主体服务区：柔和低眩光浅蓝白画布（干净无背景干扰） */}
      <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-7 space-y-7">
        {/* 上半区：4 大核心便民服务（精美双色图标 + 严格单行照应解释） */}
        <section>
          <div className="flex items-center gap-2 mb-4">
            <span className="w-1.5 h-5 rounded-full bg-[#1F75CB]" />
            <h2 className="text-base sm:text-lg font-bold text-[#0E2A47]">核心便民服务</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <button
              type="button"
              onClick={() => {
                startNewSession('social');
                navigate('/chat');
              }}
              className="gov-surface gov-surface-hover rounded-2xl p-5 text-left flex flex-col gap-3 cursor-pointer"
            >
              <IconChatBadge />
              <div className="min-w-0">
                <div className="font-bold text-base text-[#0E2A47]">人社智能问答</div>
                <p className="text-xs sm:text-sm text-[#476582] mt-1 truncate">
                  语音或打字提问，即时给出官方政策依据
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => openCalcModal('pension')}
              className="gov-surface gov-surface-hover rounded-2xl p-5 text-left flex flex-col gap-3 cursor-pointer"
            >
              <IconCalcBadge />
              <div className="min-w-0">
                <div className="font-bold text-base text-[#0E2A47]">社保待遇测算</div>
                <p className="text-xs sm:text-sm text-[#476582] mt-1 truncate">
                  官方公式算清养老缴费、失业金与退休年限
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={openGuideModal}
              className="gov-surface gov-surface-hover rounded-2xl p-5 text-left flex flex-col gap-3 cursor-pointer"
            >
              <IconGuideBadge />
              <div className="min-w-0">
                <div className="font-bold text-base text-[#0E2A47]">办事流程指引</div>
                <p className="text-xs sm:text-sm text-[#476582] mt-1 truncate">
                  提前查清各类人社业务所需材料与办理窗口
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => navigate('/records')}
              className="gov-surface gov-surface-hover rounded-2xl p-5 text-left flex flex-col gap-3 cursor-pointer"
            >
              <IconPrintBadge />
              <div className="min-w-0">
                <div className="font-bold text-base text-[#0E2A47]">咨询记录与打印</div>
                <p className="text-xs sm:text-sm text-[#476582] mt-1 truncate">
                  查看隐私保护咨询记录，一键打印办事单
                </p>
              </div>
            </button>
          </div>
        </section>

        {/* 下半区：双列分区（无右上角切换按钮），左列清亮便民业务专题 vs 右列青灰稳重后台管理 */}
        <section className={isGuest ? '' : 'grid grid-cols-1 lg:grid-cols-2 gap-6'}>
          {/* 左列：便民业务专题（面向居民，跳转至对应分类的智能问答常见问题框） */}
          <div className="rounded-2xl bg-[#ECF5FD] border border-[#BFD9F0] p-5 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <span className="w-1.5 h-5 rounded-full bg-[#2979C2]" />
                <h2 className="text-base sm:text-lg font-bold text-[#0E2A47]">便民业务专题</h2>
              </div>
              <span className="text-xs px-2.5 py-1 rounded-full bg-[#DCEEFF] text-[#1558A0] font-semibold">
                点选直达分类常见问题
              </span>
            </div>

            <div className={isGuest ? 'grid grid-cols-1 md:grid-cols-3 gap-3.5' : 'space-y-3.5'}>
              <button
                type="button"
                onClick={() => navigate('/chat?topic=social')}
                className="gov-surface gov-surface-hover w-full rounded-xl p-4 text-left flex items-center gap-4 cursor-pointer"
              >
                <IconSocialTopic />
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-base text-[#0E2A47]">社保服务专区</div>
                  <p className="text-xs sm:text-sm text-[#476582] mt-0.5 truncate">
                    养老保险选档缴费、退休审批与社保卡办理
                  </p>
                </div>
                <ArrowRight className="w-4 h-4 text-[#2979C2] shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => navigate('/chat?topic=medical')}
                className="gov-surface gov-surface-hover w-full rounded-xl p-4 text-left flex items-center gap-4 cursor-pointer"
              >
                <IconMedicalTopic />
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-base text-[#0E2A47]">医保服务专区</div>
                  <p className="text-xs sm:text-sm text-[#476582] mt-0.5 truncate">
                    异地就医备案、住院门诊报销与家庭共济
                  </p>
                </div>
                <ArrowRight className="w-4 h-4 text-[#0284C7] shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => navigate('/chat?topic=job')}
                className="gov-surface gov-surface-hover w-full rounded-xl p-4 text-left flex items-center gap-4 cursor-pointer"
              >
                <IconJobTopic />
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-base text-[#0E2A47]">就业创业专区</div>
                  <p className="text-xs sm:text-sm text-[#476582] mt-0.5 truncate">
                    失业金申领、毕业生补贴与免费技能培训
                  </p>
                </div>
                <ArrowRight className="w-4 h-4 text-[#2563EB] shrink-0" />
              </button>
            </div>
          </div>

          {/* 右列：政策与记录管理（面向工作人员，视觉与左列明显区分，访客自动隐藏） */}
          {!isGuest && (
            <div className="rounded-2xl bg-[#DEE8F2] border border-[#B8CADF] p-5 shadow-xs">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <span className="w-1.5 h-5 rounded-full bg-[#4A6B8C]" />
                  <h2 className="text-base sm:text-lg font-bold text-[#1A334E]">政策与记录管理</h2>
                </div>
                <span className="text-xs px-2.5 py-1 rounded-full bg-[#CFDCEB] text-[#2C4A69] font-semibold">
                  社区后台维护模块
                </span>
              </div>

              <div className="space-y-3.5">
                <button
                  type="button"
                  onClick={() => navigate('/knowledge')}
                  className="gov-admin-card w-full rounded-xl p-4 text-left flex items-center gap-4 cursor-pointer"
                >
                  <IconKnowledgeAdmin />
                  <div className="flex-1 min-w-0">
                    <div className="font-bold text-base text-[#142D47]">人社知识库管理</div>
                    <p className="text-xs sm:text-sm text-[#49647F] mt-0.5 truncate">
                      搜索现行有效政策清单，新规发布时作废旧条文
                    </p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#527397] shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={() => navigate('/files')}
                  className="gov-admin-card w-full rounded-xl p-4 text-left flex items-center gap-4 cursor-pointer"
                >
                  <IconFilesAdmin />
                  <div className="flex-1 min-w-0">
                    <div className="font-bold text-base text-[#142D47]">人社文件管理</div>
                    <p className="text-xs sm:text-sm text-[#49647F] mt-0.5 truncate">
                      上传归档官方政策文件，自动解析入库供检索
                    </p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#527397] shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={() => navigate('/records')}
                  className="gov-admin-card w-full rounded-xl p-4 text-left flex items-center gap-4 cursor-pointer"
                >
                  <IconRecordsAdmin />
                  <div className="flex-1 min-w-0">
                    <div className="font-bold text-base text-[#142D47]">记录统计与导出</div>
                    <p className="text-xs sm:text-sm text-[#49647F] mt-0.5 truncate">
                      检索全部隐私保护咨询记录，批量导出 Word 台账
                    </p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#527397] shrink-0" />
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
