import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calculator, ArrowRight, X } from 'lucide-react';
import { useUiStore } from '../stores/useUiStore';
import { useDataStore } from '../stores/useDataStore';
import { useAuthStore } from '../stores/useAuthStore';

type CalcTab = 'pension' | 'unemployment' | 'retire';

// 2026 邢台市参考全口径社平工资基数（元/月，确定性官方公式参数）
const BASE_AVG_WAGE = 6800;
const UNEMPLOYMENT_MONTHLY = 1980;

export const BenefitCalcModal: React.FC = () => {
  const navigate = useNavigate();
  const { calcModalOpen, calcInitialTab, closeCalcModal, showToast } = useUiStore();
  const askQuestion = useDataStore((s) => s.askQuestion);
  const user = useAuthStore((s) => s.user);

  const [tab, setTab] = useState<CalcTab>(calcInitialTab);

  // 1. 灵活就业养老缴费参数
  const [tierPercent, setTierPercent] = useState<number>(60);
  // 2. 失业金测算参数
  const [unempYears, setUnempYears] = useState<number>(4);
  // 3. 退休年龄核验参数
  const [gender, setGender] = useState<'male' | 'female-worker' | 'female-cadre'>('male');
  const [paidYears, setPaidYears] = useState<number>(15);

  useEffect(() => {
    if (calcModalOpen) {
      setTab(calcInitialTab);
    }
  }, [calcModalOpen, calcInitialTab]);

  if (!calcModalOpen) return null;

  // 确定性公式计算结果
  const payBase = Math.round((BASE_AVG_WAGE * tierPercent) / 100);
  const monthlyPay = Math.round(payBase * 0.2);
  const personalPart = Math.round(payBase * 0.08);
  const yearlyPay = monthlyPay * 12;

  const unempMonths = unempYears < 1 ? 0 : unempYears < 5 ? 12 : unempYears < 10 ? 18 : 24;
  const unempTotal = unempMonths * UNEMPLOYMENT_MONTHLY;

  const targetRetireAge = gender === 'male' ? '60周岁（按渐进式政策核验）' : gender === 'female-cadre' ? '55周岁（按渐进式政策核验）' : '50周岁（灵活就业通常55周岁）';
  const meetsYears = paidYears >= 15;

  const handleSendToChat = () => {
    let summaryQuestion = '';
    if (tab === 'pension') {
      summaryQuestion = `我刚用待遇测算工具选了灵活就业养老保险 ${tierPercent}% 档次（月缴约 ${monthlyPay} 元、年缴约 ${yearlyPay} 元），请问接下来怎么办理参保缴费和选档？`;
    } else if (tab === 'unemployment') {
      summaryQuestion = `我累计缴纳失业保险 ${unempYears} 年，按官方公式测算最长可领 ${unempMonths} 个月（参考合计约 ${unempTotal.toLocaleString()} 元），请问怎么线上申请失业金？`;
    } else {
      summaryQuestion = `我目前已累计缴纳养老保险 ${paidYears} 年，对照法定退休年龄（${targetRetireAge}），请问提前多久带什么材料办理退休审批？`;
    }

    askQuestion({
      question: summaryQuestion,
      topic: tab === 'unemployment' ? 'job' : 'social',
      inputMode: 'calc',
      stationName: user?.stationName || '清风社区便民服务站',
    });
    closeCalcModal();
    navigate('/chat');
    showToast('已将测算结果带入智能问答，并同步保存咨询记录');
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 bg-[#0E2A47]/55 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={closeCalcModal}
    >
      <div
        className="w-full max-w-2xl rounded-2xl bg-[#F4F9FD] border border-[#C4DAEE] shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="gov-blue-bg px-5 py-4 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <Calculator className="w-5 h-5 text-[#BAE6FD]" />
            <div>
              <h3 className="font-bold text-base">社保与失业待遇官方公式测算</h3>
              <p className="text-xs text-[#DCEEFF]">采用邢台市官方确定性计算公式，拒绝模型口算误差</p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeCalcModal}
            aria-label="关闭测算弹窗"
            className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 3 个公式 Tab */}
        <div className="px-5 pt-4 flex flex-wrap gap-2 border-b border-[#D4E4F4] bg-[#EBF3FB] pb-3 shrink-0">
          {[
            { id: 'pension' as const, label: '灵活就业养老缴费' },
            { id: 'unemployment' as const, label: '失业保险金月数与金额' },
            { id: 'retire' as const, label: '退休年龄与缴费年限核验' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition cursor-pointer ${
                tab === item.id
                  ? 'bg-[#1F75CB] text-white shadow-xs'
                  : 'bg-white text-[#355474] border border-[#C4DAEE] hover:bg-[#F7FBFF]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="p-5 space-y-4 overflow-y-auto">
          {tab === 'pension' && (
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between text-sm font-semibold text-[#0E2A47] mb-2">
                  <span>选择缴费基数档次（60% ～ 300%）</span>
                  <span className="text-[#1558A0] font-bold">{tierPercent}% 档</span>
                </div>
                <input
                  type="range"
                  min={60}
                  max={300}
                  step={10}
                  value={tierPercent}
                  onChange={(e) => setTierPercent(Number(e.target.value))}
                  className="w-full accent-[#1F75CB] cursor-pointer"
                />
                <div className="flex flex-wrap gap-2 mt-2">
                  {[60, 80, 100, 150, 200, 300].map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setTierPercent(v)}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold border cursor-pointer ${
                        tierPercent === v
                          ? 'bg-[#1F75CB] text-white border-[#1F75CB]'
                          : 'bg-white text-[#355474] border-[#C4DAEE]'
                      }`}
                    >
                      {v}%
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="rounded-xl bg-white border border-[#C4DAEE] p-3.5">
                  <div className="text-xs text-[#476582]">月缴费基数（参考）</div>
                  <div className="text-xl font-bold text-[#0E2A47] mt-1">¥ {payBase.toLocaleString()}</div>
                </div>
                <div className="rounded-xl bg-[#E8F3FD] border border-[#96C3EB] p-3.5">
                  <div className="text-xs text-[#1558A0] font-medium">每月应缴（20%）</div>
                  <div className="text-xl font-bold text-[#1558A0] mt-1">¥ {monthlyPay.toLocaleString()}</div>
                  <div className="text-xs text-[#476582] mt-0.5">含个人账户 ¥{personalPart}</div>
                </div>
                <div className="rounded-xl bg-white border border-[#C4DAEE] p-3.5">
                  <div className="text-xs text-[#476582]">全年合计应缴</div>
                  <div className="text-xl font-bold text-[#0E2A47] mt-1">¥ {yearlyPay.toLocaleString()}</div>
                </div>
              </div>
              <p className="text-xs text-[#476582]">
                依据：邢人社发〔2026〕8号 · 实际扣款以河北省税务局年度正式核定社平基数为准。
              </p>
            </div>
          )}

          {tab === 'unemployment' && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-[#0E2A47] mb-2">
                  累计缴纳失业保险年限：{unempYears} 年
                </label>
                <input
                  type="range"
                  min={0}
                  max={15}
                  step={1}
                  value={unempYears}
                  onChange={(e) => setUnempYears(Number(e.target.value))}
                  className="w-full accent-[#1F75CB] cursor-pointer"
                />
                <div className="flex justify-between text-xs text-[#476582] mt-1">
                  <span>不满1年</span>
                  <span>1–4年（12个月）</span>
                  <span>5–9年（18个月）</span>
                  <span>10年以上（24个月）</span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-xl bg-[#E8F3FD] border border-[#96C3EB] p-4">
                  <div className="text-xs text-[#1558A0] font-medium">最长可领取月数</div>
                  <div className="text-2xl font-bold text-[#1558A0] mt-1">
                    {unempMonths > 0 ? `${unempMonths} 个月` : '暂不符合领取条件'}
                  </div>
                </div>
                <div className="rounded-xl bg-white border border-[#C4DAEE] p-4">
                  <div className="text-xs text-[#476582]">参考累计金额（按 {UNEMPLOYMENT_MONTHLY} 元/月）</div>
                  <div className="text-2xl font-bold text-[#0E2A47] mt-1">¥ {unempTotal.toLocaleString()}</div>
                  <div className="text-xs text-[#15803D] mt-0.5">领取期间同步代缴职工基本医保</div>
                </div>
              </div>
              <p className="text-xs text-[#476582]">
                依据：邢人社发〔2026〕14号 · 需满足非因本人意愿中断就业并已办理失业登记。
              </p>
            </div>
          )}

          {tab === 'retire' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-[#0E2A47] mb-1.5">参保人员身份类别</label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value as typeof gender)}
                    className="w-full rounded-xl border border-[#C4DAEE] bg-white px-3.5 py-2.5 text-sm text-[#0E2A47]"
                  >
                    <option value="male">男性参保人员</option>
                    <option value="female-worker">女性企业工人 / 灵活就业</option>
                    <option value="female-cadre">女性管理技术岗位</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#0E2A47] mb-1.5">
                    当前累计缴费年限（年）
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={45}
                    value={paidYears}
                    onChange={(e) => setPaidYears(Math.max(0, Number(e.target.value)))}
                    className="w-full rounded-xl border border-[#C4DAEE] bg-white px-3.5 py-2.5 text-sm text-[#0E2A47]"
                  />
                </div>
              </div>

              <div className="rounded-xl bg-white border border-[#C4DAEE] p-4 space-y-2">
                <div className="text-sm text-[#0E2A47]">
                  <span className="text-[#476582]">对照法定退休年龄：</span>
                  <strong className="text-[#1558A0]">{targetRetireAge}</strong>
                </div>
                <div className="text-sm text-[#0E2A47]">
                  <span className="text-[#476582]">最低缴费年限核验：</span>
                  <strong className={meetsYears ? 'text-[#15803D]' : 'text-[#C2410C]'}>
                    {meetsYears
                      ? `已满 15 年基础要求（当前 ${paidYears} 年，请注意结合退休年度核对渐进式最低年限）`
                      : `当前 ${paidYears} 年，距 15 年基础年限还差 ${15 - paidYears} 年，建议继续参保缴费`}
                  </strong>
                </div>
              </div>
              <p className="text-xs text-[#476582]">
                依据：邢人社办〔2026〕5号 · 具体退休月份请提前 1 个月带身份证与人事档案到社区便民服务站预审。
              </p>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-3 border-t border-[#D4E4F4]">
            <button
              type="button"
              onClick={closeCalcModal}
              className="px-4 py-2 rounded-xl border border-[#C4DAEE] bg-white hover:bg-[#EBF3FB] text-sm text-[#355474] cursor-pointer"
            >
              关闭
            </button>
            <button
              type="button"
              onClick={handleSendToChat}
              className="gov-btn px-5 py-2 rounded-xl bg-[#1F75CB] hover:bg-[#1558A0] text-white text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <span>带着测算结果去智能问答</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
