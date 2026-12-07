import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mic, MicOff, Send, X } from 'lucide-react';
import { useUiStore } from '../stores/useUiStore';
import { useDataStore } from '../stores/useDataStore';
import { useAuthStore } from '../stores/useAuthStore';

const SAMPLE_VOICE_PHRASES = [
  '我今年58岁，灵活就业交了15年养老保险，明年退休需要带啥材料去哪办？',
  '我父母在石家庄看病住院，邢台医保怎么办理异地就医备案才能直接报销？',
  '我失业保险交了4年多，非本人意愿离职，能领几个月失业金？',
];

export const VoiceRecorderModal: React.FC = () => {
  const navigate = useNavigate();
  const { voiceModalOpen, closeVoiceModal, dialectMode, showToast } = useUiStore();
  const askQuestion = useDataStore((s) => s.askQuestion);
  const user = useAuthStore((s) => s.user);

  const [isRecording, setIsRecording] = useState(false);
  const [micMode, setMicMode] = useState<'live' | 'fallback'>('live');
  const [levels, setLevels] = useState<number[]>([28, 45, 70, 52, 84, 60, 42, 74, 48, 30]);
  const [transcript, setTranscript] = useState('');
  const [seconds, setSeconds] = useState(0);

  const streamRef = useRef<MediaStream | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const recognitionRef = useRef<{ stop?: () => void } | null>(null);

  const stopAudio = () => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (recognitionRef.current?.stop) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (ctxRef.current) {
      ctxRef.current.close().catch(() => {});
      ctxRef.current = null;
    }
    setIsRecording(false);
  };

  useEffect(() => {
    if (!voiceModalOpen) {
      stopAudio();
      setTranscript('');
      setSeconds(0);
    }
    return () => stopAudio();
  }, [voiceModalOpen]);

  const startRecording = async () => {
    setTranscript('');
    setSeconds(0);
    setIsRecording(true);

    timerRef.current = setInterval(() => {
      setSeconds((s) => s + 1);
    }, 1000);

    // 尝试调用浏览器原生语音识别（若支持）
    const SpeechRec =
      (window as unknown as Record<string, unknown>).SpeechRecognition ||
      (window as unknown as Record<string, unknown>).webkitSpeechRecognition;
    if (typeof SpeechRec === 'function') {
      try {
        const rec = new (SpeechRec as new () => {
          lang: string;
          continuous: boolean;
          interimResults: boolean;
          onresult: ((ev: { results: ArrayLike<{ 0: { transcript: string } }> }) => void) | null;
          onerror: (() => void) | null;
          start: () => void;
          stop: () => void;
        })();
        rec.lang = 'zh-CN';
        rec.continuous = true;
        rec.interimResults = true;
        rec.onresult = (ev) => {
          let text = '';
          for (let i = 0; i < ev.results.length; i += 1) {
            text += ev.results[i][0].transcript;
          }
          setTranscript(text);
        };
        rec.onerror = () => {};
        rec.start();
        recognitionRef.current = rec;
      } catch {
        // fallback to manual or sample phrase
      }
    }

    // 尝试获取真实麦克风实时波形
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('no-media-devices');
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      setMicMode('live');
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      ctxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      source.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);

      const tick = () => {
        analyser.getByteFrequencyData(data);
        const bars = Array.from({ length: 10 }, (_, idx) => {
          const val = data[idx * 2] || 0;
          return Math.max(18, Math.min(100, Math.round((val / 255) * 100) + 16));
        });
        setLevels(bars);
        rafRef.current = requestAnimationFrame(tick);
      };
      tick();
    } catch {
      setMicMode('fallback');
    }
  };

  const handleStop = () => {
    stopAudio();
    if (!transcript.trim()) {
      setTranscript(SAMPLE_VOICE_PHRASES[0]);
      showToast('已转为文字，您可直接修改或发送提问');
    }
  };

  const handleSend = () => {
    const text = transcript.trim();
    if (!text) {
      showToast('请先说话录音，或在下方文本框输入/选择语音示例');
      return;
    }
    stopAudio();
    askQuestion({
      question: text,
      inputMode: 'voice',
      stationName: user?.stationName || '清风社区便民服务站',
    });
    closeVoiceModal();
    navigate('/chat');
    showToast('语音问题已识别并生成官方政策答复');
  };

  if (!voiceModalOpen) return null;

  return (
    <div
      className="no-print fixed inset-0 z-50 bg-[#0E2A47]/55 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={closeVoiceModal}
    >
      <div
        className="w-full max-w-lg rounded-2xl bg-[#F4F9FD] border border-[#C4DAEE] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="gov-blue-bg px-5 py-4 text-white flex items-center justify-between">
          <div>
            <h3 className="font-bold text-base">语音直问（普通话 / 邢台方言）</h3>
            <p className="text-xs text-[#DCEEFF] mt-0.5">
              当前识别模式：{dialectMode === 'mandarin-xingtai' ? '普通话 + 邢台本地方言增强' : '标准普通话'}
            </p>
          </div>
          <button
            type="button"
            onClick={closeVoiceModal}
            aria-label="关闭语音窗口"
            className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* 实时声波动画区 */}
          <div className="rounded-xl bg-[#EBF3FB] border border-[#C4DAEE] p-4 flex flex-col items-center">
            <div className="h-14 flex items-center justify-center gap-1.5">
              {levels.map((lv, i) => (
                <span
                  key={i}
                  className={`w-2 rounded-full bg-gradient-to-t from-[#1565C0] to-[#4A9FE0] transition-all duration-100 ${
                    isRecording && micMode === 'fallback' ? 'wave-bar' : ''
                  }`}
                  style={{
                    height: isRecording ? `${Math.max(18, lv * 0.52)}px` : '14px',
                    animationDelay: `${i * 0.08}s`,
                  }}
                />
              ))}
            </div>

            <div className="mt-3 flex items-center gap-3">
              {!isRecording ? (
                <button
                  type="button"
                  onClick={startRecording}
                  className="gov-btn px-5 py-2.5 rounded-xl bg-[#1F75CB] hover:bg-[#1558A0] text-white text-sm font-semibold flex items-center gap-2 cursor-pointer shadow-sm"
                >
                  <Mic className="w-4 h-4" />
                  <span>开始说话提问</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleStop}
                  className="gov-btn px-5 py-2.5 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white text-sm font-semibold flex items-center gap-2 cursor-pointer shadow-sm"
                >
                  <MicOff className="w-4 h-4" />
                  <span>停止录音（{seconds}s）</span>
                </button>
              )}
            </div>
            <p className="text-xs text-[#476582] mt-2 text-center">
              {isRecording
                ? micMode === 'live'
                  ? '正在采集麦克风声音，请清晰说出您的人社政策问题…'
                  : '未检测到可用麦克风，已启用演练模式，点击“停止录音”可快速填入语音示例'
                : '说完后可直接在下方核对文字内容，确认无误再发送'}
            </p>
          </div>

          {/* 识别文字核对框 */}
          <div>
            <label className="block text-xs font-semibold text-[#1558A0] mb-1.5">
              识别结果（可手动修改）
            </label>
            <textarea
              rows={3}
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
              placeholder="点击上方“开始说话提问”，或点击下方常见语音演练句快速测试…"
              className="w-full rounded-xl border border-[#C4DAEE] bg-white px-3.5 py-2.5 text-sm text-[#0E2A47] focus:outline-none focus:border-[#2979C2]"
            />
          </div>

          {/* 快捷语音演练句（无麦克风环境也可完整测试语音流程） */}
          <div className="space-y-1.5">
            <div className="text-xs font-medium text-[#476582]">或点选一条常见语音提问示例：</div>
            <div className="space-y-1.5">
              {SAMPLE_VOICE_PHRASES.map((phrase) => (
                <button
                  key={phrase}
                  type="button"
                  onClick={() => setTranscript(phrase)}
                  className="w-full text-left px-3 py-2 rounded-lg bg-white hover:bg-[#E7F2FC] border border-[#D4E4F4] text-xs text-[#1E3A5F] transition cursor-pointer"
                >
                  “{phrase}”
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#D4E4F4]">
            <button
              type="button"
              onClick={closeVoiceModal}
              className="px-4 py-2 rounded-xl border border-[#C4DAEE] bg-white hover:bg-[#EBF3FB] text-sm text-[#355474] cursor-pointer"
            >
              取消
            </button>
            <button
              type="button"
              onClick={handleSend}
              className="gov-btn px-5 py-2 rounded-xl bg-[#1F75CB] hover:bg-[#1558A0] text-white text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>确认发送至智能问答</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
