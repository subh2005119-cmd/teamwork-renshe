import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Plus,
  Mic,
  Send,
  Volume2,
  Square,
  Printer,
  BookOpenCheck,
  ChevronDown,
  ChevronUp,
  MessageSquare,
} from 'lucide-react';
import { GuidedOptionBox } from '../components/GuidedOptionBox';
import { TOPIC_FAQS } from '../data/topicFaqs';
import { useDataStore } from '../stores/useDataStore';
import { useUiStore } from '../stores/useUiStore';
import { useAuthStore } from '../stores/useAuthStore';
import type { FollowUpOption, TopicKey } from '../types';

const TOPIC_TABS: { key: TopicKey; label: string }[] = [
  { key: 'social', label: '社保服务' },
  { key: 'medical', label: '医保服务' },
  { key: 'job', label: '就业创业' },
];

export const ChatPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const user = useAuthStore((s) => s.user);
  const {
    sessions,
    activeSessionId,
    activeChatTopic,
    setActiveChatTopic,
    startNewSession,
    selectSession,
    askQuestion,
  } = useDataStore();
  const { speechRate, openVoiceModal, openCalcModal, openPrintModal, showToast } = useUiStore();

  const [inputText, setInputText] = useState('');
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const [expandedCiteId, setExpandedCiteId] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const isGuest = !user || user.role === 'guest';

  // 当从服务大厅的社保/医保/就业专题卡片带着 ?topic= 跳转进入时，自动切换对应专题并展示其常见问题选项框
  useEffect(() => {
    const topicParam = searchParams.get('topic');
    if (topicParam === 'social' || topicParam === 'medical' || topicParam === 'job') {
      startNewSession(topicParam);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams, startNewSession]);

  const activeSession = sessions.find((s) => s.id === activeSessionId) || null;

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeSession?.messages.length]);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handleSend = (text?: string, topicOverride?: TopicKey) => {
    const q = (text ?? inputText).trim();
    if (!q) return;
    askQuestion({
      question: q,
      topic: topicOverride || activeChatTopic,
      inputMode: 'text',
      stationName: user?.stationName || '清风社区便民服务站',
    });
    if (!text) setInputText('');
  };

  const handleSpeak = (msgId: string, text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      showToast('当前浏览器暂不支持语音播报功能');
      return;
    }
    if (speakingMsgId === msgId) {
      window.speechSynthesis.cancel();
      setSpeakingMsgId(null);
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'zh-CN';
    utter.rate = speechRate;
    utter.onend = () => setSpeakingMsgId(null);
    utter.onerror = () => setSpeakingMsgId(null);
    setSpeakingMsgId(msgId);
    window.speechSynthesis.speak(utter);
  };

  const handleFollowUpClick = (opt: FollowUpOption, recordId?: string) => {
    if (opt.action === 'ask') {
      handleSend(opt.label);
    } else if (opt.action === 'calc') {
      openCalcModal(opt.calcTab || 'pension');
    } else if (opt.action === 'print') {
      if (recordId) {
        openPrintModal(recordId);
      } else {
        navigate('/records');
      }
    } else if (opt.action === 'records') {
      navigate('/records');
    } else if (opt.action === 'close') {
      showToast('好的，祝您办事顺利！如需继续咨询可随时提问');
    }
  };

  const currentTopicCfg = TOPIC_FAQS[activeChatTopic];

  return (
    <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-5 flex-1 flex flex-col lg:flex-row gap-5">
      {/* 左侧历史会话栏（真实支持新建与历史切换） */}
      <aside className="w-full lg:w-72 shrink-0 flex flex-col gap-3">
        <button
          type="button"
          onClick={() => startNewSession(activeChatTopic)}
          className="gov-btn w-full py-3 px-4 rounded-xl bg-gradient-to-r from-[#2979C2] to-[#1565C0] hover:from-[#1F6BB3] hover:to-[#1053A0] text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>新建政策咨询</span>
        </button>

        <div className="rounded-2xl bg-[#F4F9FD] border border-[#C4DAEE] p-3.5 flex-1 flex flex-col max-h-[260px] lg:max-h-[calc(100vh-240px)]">
          <div className="text-xs font-bold text-[#1558A0] px-1.5 pb-2 border-b border-[#DCEAF6] flex items-center justify-between">
            <span>历史咨询会话</span>
            <span className="text-[#476582] font-normal">{sessions.length} 条</span>
          </div>

          <div className="mt-2 space-y-1.5 overflow-y-auto flex-1 pr-0.5">
            {sessions.map((sess) => {
              const active = sess.id === activeSessionId;
              const badge =
                sess.topic === 'medical' ? '医保' : sess.topic === 'job' ? '就业' : '社保';
              return (
                <button
                  key={sess.id}
                  type="button"
                  onClick={() => selectSession(sess.id)}
                  className={`w-full text-left p-2.5 rounded-xl border transition cursor-pointer ${
                    active
                      ? 'bg-[#E5F2FD] border-[#4A9FE0] text-[#0E2A47]'
                      : 'bg-white/80 hover:bg-white border-transparent hover:border-[#C4DAEE] text-[#355474]'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <MessageSquare className="w-3.5 h-3.5 text-[#2979C2] shrink-0" />
                    <span className="text-xs sm:text-sm font-semibold truncate">{sess.title}</span>
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[11px] text-[#647E9A]">
                    <span className="px-1.5 py-0.5 rounded bg-[#E7F0F9] text-[#1558A0] font-medium">
                      {badge}
                    </span>
                    <span>{sess.createdAt.slice(5)}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </aside>

      {/* 右侧主问答对话区 */}
      <section className="flex-1 min-w-0 rounded-2xl bg-[#F4F9FD] border border-[#C4DAEE] shadow-xs flex flex-col overflow-hidden min-h-[540px]">
        {/* 顶部三分专题引导切换栏（社保服务 / 医保服务 / 就业创业） */}
        <div className="px-4 sm:px-6 py-3.5 bg-[#EAF3FB] border-b border-[#D4E4F4] flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-[#476582] mr-1">常见业务分类：</span>
            {TOPIC_TABS.map((t) => {
              const isSelected = activeChatTopic === t.key;
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => {
                    setActiveChatTopic(t.key);
                    if (activeSession) {
                      startNewSession(t.key);
                    }
                  }}
                  className={`px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-semibold transition cursor-pointer ${
                    isSelected
                      ? 'bg-[#1F75CB] text-white shadow-xs'
                      : 'bg-white text-[#355474] border border-[#C4DAEE] hover:bg-[#F7FBFF]'
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => openCalcModal('pension')}
            className="text-xs font-semibold text-[#1558A0] bg-white hover:bg-[#E5F2FD] border border-[#BBD8F2] px-3 py-1.5 rounded-lg cursor-pointer"
          >
            打开待遇测算工具
          </button>
        </div>

        {/* 对话内容区 */}
        <div className="flex-1 p-4 sm:p-6 overflow-y-auto space-y-5">
          {/* 未开始对话时：展示当前分类对应的 5 条常见问题全宽点击选项框（严格匹配用户参考图样式） */}
          {!activeSession ? (
            <div className="max-w-3xl mx-auto space-y-4">
              <div className="rounded-2xl bg-white border border-[#D4E4F4] p-5 shadow-xs">
                <div className="flex items-center gap-2 mb-3">
                  <span className="px-2.5 py-0.5 rounded-md bg-[#E5F2FD] text-[#1558A0] text-xs font-bold">
                    人社政策助手 · {currentTopicCfg.name}
                  </span>
                  <span className="text-xs text-[#647E9A]">点击下方问题即可立即获取官方依据</span>
                </div>
                <GuidedOptionBox
                  prompt={currentTopicCfg.intro}
                  options={currentTopicCfg.questions.map((q) => ({
                    label: q,
                    onClick: () => handleSend(q, activeChatTopic),
                  }))}
                />
              </div>
            </div>
          ) : (
            <div className="max-w-4xl mx-auto space-y-5">
              {activeSession.messages.map((msg) =>
                msg.role === 'user' ? (
                  <div key={msg.id} className="flex justify-end">
                    <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-gradient-to-r from-[#2979C2] to-[#1565C0] text-white px-4 py-3 shadow-xs">
                      <div className="text-sm sm:text-base leading-relaxed">{msg.text}</div>
                      <div className="mt-1.5 flex items-center justify-end gap-2 text-[11px] text-[#DCEEFF]">
                        {msg.inputMode === 'voice' && (
                          <span className="px-1.5 py-0.5 rounded bg-white/20">语音提问</span>
                        )}
                        {msg.inputMode === 'calc' && (
                          <span className="px-1.5 py-0.5 rounded bg-white/20">待遇测算</span>
                        )}
                        <span>{msg.timestamp}</span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div key={msg.id} className="flex justify-start">
                    <div className="w-full max-w-[95%] rounded-2xl rounded-tl-sm bg-white border border-[#C4DAEE] p-4 sm:p-5 shadow-xs space-y-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#1558A0] bg-[#E8F3FD] px-2.5 py-1 rounded-lg">
                          人社智能助手答复
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleSpeak(msg.id, msg.text)}
                            className={`px-2.5 py-1 rounded-lg text-xs font-semibold border flex items-center gap-1 cursor-pointer transition ${
                              speakingMsgId === msg.id
                                ? 'bg-[#FEE2E2] border-[#FCA5A5] text-[#B91C1C]'
                                : 'bg-[#F4F9FD] hover:bg-[#E5F2FD] border-[#C4DAEE] text-[#1558A0]'
                            }`}
                          >
                            {speakingMsgId === msg.id ? (
                              <>
                                <Square className="w-3.5 h-3.5" />
                                <span>停止播报</span>
                              </>
                            ) : (
                              <>
                                <Volume2 className="w-3.5 h-3.5" />
                                <span>语音播报（{speechRate}x）</span>
                              </>
                            )}
                          </button>

                          {msg.recordId && (
                            <button
                              type="button"
                              onClick={() => openPrintModal(msg.recordId!)}
                              className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#F4F9FD] hover:bg-[#E5F2FD] border border-[#C4DAEE] text-[#1558A0] flex items-center gap-1 cursor-pointer"
                            >
                              <Printer className="w-3.5 h-3.5" />
                              <span>打印咨询单</span>
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="text-sm sm:text-base text-[#0E2A47] leading-relaxed whitespace-pre-line">
                        {msg.text}
                      </div>

                      {/* 官方政策依据卡片 */}
                      {msg.citation && (
                        <div className="rounded-xl bg-[#EEF6FD] border border-[#BBD8F2] p-3.5 text-xs sm:text-sm space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 font-semibold text-[#1558A0]">
                              <BookOpenCheck className="w-4 h-4 shrink-0" />
                              <span>
                                官方政策依据：《{msg.citation.docTitle}》（{msg.citation.docNo}）
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedCiteId((prev) => (prev === msg.id ? null : msg.id))
                                }
                                className="text-xs text-[#1F75CB] hover:underline flex items-center gap-0.5 cursor-pointer"
                              >
                                <span>{expandedCiteId === msg.id ? '收起原文' : '查看条文摘要'}</span>
                                {expandedCiteId === msg.id ? (
                                  <ChevronUp className="w-3.5 h-3.5" />
                                ) : (
                                  <ChevronDown className="w-3.5 h-3.5" />
                                )}
                              </button>
                              {!isGuest && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    navigate(
                                      `/knowledge?docNo=${encodeURIComponent(msg.citation!.docNo)}`
                                    )
                                  }
                                  className="px-2 py-0.5 rounded bg-white border border-[#BBD8F2] text-xs font-semibold text-[#1558A0] hover:bg-[#1F75CB] hover:text-white transition cursor-pointer"
                                >
                                  核验政策库 →
                                </button>
                              )}
                            </div>
                          </div>
                          {expandedCiteId === msg.id && (
                            <div className="pt-2 border-t border-[#CDE2F5] text-xs text-[#355474] leading-relaxed">
                              {msg.citation.excerpt}
                            </div>
                          )}
                        </div>
                      )}

                      {/* 追问引导选项框（严格匹配参考图全宽按钮组） */}
                      {msg.followUps && msg.followUps.length > 0 && (
                        <GuidedOptionBox
                          className="pt-1"
                          prompt={msg.followUpPrompt}
                          options={msg.followUps.map((f) => ({
                            label: f.label,
                            onClick: () => handleFollowUpClick(f, msg.recordId),
                          }))}
                        />
                      )}
                    </div>
                  </div>
                )
              )}
              <div ref={bottomRef} />
            </div>
          )}
        </div>

        {/* 底部提问输入栏 */}
        <div className="p-3.5 sm:p-4 bg-[#EAF3FB] border-t border-[#D4E4F4]">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="max-w-4xl mx-auto flex items-center gap-2.5"
          >
            <button
              type="button"
              onClick={openVoiceModal}
              title="语音输入提问"
              className="gov-btn px-3.5 py-2.5 rounded-xl bg-white hover:bg-[#DCEEFF] border border-[#BBD8F2] text-[#1558A0] text-xs sm:text-sm font-semibold flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <Mic className="w-4 h-4" />
              <span className="hidden sm:inline">语音提问</span>
            </button>

            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="请直接输入您的社保、医保或就业问题（个人手机号与身份证号将自动隐藏保护）…"
              className="flex-1 rounded-xl border border-[#C4DAEE] bg-white px-4 py-2.5 text-sm sm:text-base text-[#0E2A47] placeholder:text-[#7E98B3] focus:outline-none focus:border-[#2979C2]"
            />

            <button
              type="submit"
              className="gov-btn px-5 py-2.5 rounded-xl bg-[#1F75CB] hover:bg-[#1558A0] text-white text-sm font-semibold flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <Send className="w-4 h-4" />
              <span>发送</span>
            </button>
          </form>
        </div>
      </section>
    </div>
  );
};
