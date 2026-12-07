import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Volume2, UserPlus, X } from 'lucide-react';
import { useAuthStore } from '../stores/useAuthStore';
import { useDataStore } from '../stores/useDataStore';
import { useUiStore } from '../stores/useUiStore';

type ProfileTab = 'overview' | 'team' | 'voice';

export const ProfileCenterPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const { records, policies, files, team, printedCount, addTeamMember } = useDataStore();
  const { isElderly, toggleElderly, speechRate, setSpeechRate, dialectMode, setDialectMode, showToast } =
    useUiStore();

  const [tab, setTab] = useState<ProfileTab>('overview');
  const [inviteOpen, setInviteOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newStaffNo, setNewStaffNo] = useState('');
  const [newPos, setNewPos] = useState('窗口专员');
  const [newPhone, setNewPhone] = useState('');

  const voiceCount = records.filter((r) => r.inputMode === 'voice').length;
  const voiceRatio = records.length ? Math.round((voiceCount / records.length) * 100) : 0;
  const activePoliciesCount = policies.filter((p) => p.status === 'active').length;

  const handleLogout = () => {
    logout();
    showToast('已安全退出登录');
    navigate('/login', { replace: true });
  };

  const handleTestSpeech = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      showToast('当前浏览器不支持语音播报试听');
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(
      '您好，欢迎使用邢台市社区人社智能问答系统，这是当前语音播报语速试听。'
    );
    utter.lang = 'zh-CN';
    utter.rate = speechRate;
    window.speechSynthesis.speak(utter);
    showToast(`正在以 ${speechRate}x 语速试听播报`);
  };

  const handleInviteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newPhone.trim()) {
      showToast('请填写成员姓名和联系电话');
      return;
    }
    const cleanPhone = newPhone.trim();
    const maskedPhone =
      cleanPhone.length >= 11 ? `${cleanPhone.slice(0, 3)}****${cleanPhone.slice(-4)}` : cleanPhone;

    addTeamMember({
      name: newName.trim(),
      staffNo: newStaffNo.trim() || String(312 + team.length),
      position: newPos,
      maskedPhone,
    });
    setInviteOpen(false);
    setNewName('');
    setNewStaffNo('');
    setNewPhone('');
    showToast(`已将 ${newName.trim()} 加入社区站点团队`);
  };

  return (
    <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 flex-1 flex flex-col lg:flex-row gap-6">
      {/* 左侧纯文字极简导航栏：严格无任何图标、无右侧箭头 */}
      <aside className="w-full lg:w-64 shrink-0">
        <div className="gov-sidebar-bg rounded-2xl p-4 text-white shadow-md flex flex-col justify-between min-h-[280px] lg:min-h-[460px]">
          <div className="space-y-4">
            <div className="pb-3.5 border-b border-white/20 px-2">
              <div className="text-lg font-bold tracking-wide">{user?.name || '社区管理员'}</div>
              <div className="text-xs text-[#DCEEFF] mt-1">{user?.stationName || '清风社区便民服务站'}</div>
            </div>

            <nav className="space-y-1.5" aria-label="个人账号中心菜单">
              {[
                { key: 'overview' as const, label: '账号与服务概览' },
                { key: 'team' as const, label: '社区站点团队' },
                { key: 'voice' as const, label: '语音与适老偏好' },
              ].map((item) => {
                const active = tab === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setTab(item.key)}
                    className={`w-full text-left px-4 py-3 rounded-xl text-sm transition cursor-pointer ${
                      active
                        ? 'bg-white text-[#1558A0] font-bold shadow-xs'
                        : 'text-[#E4F2FF] hover:bg-white/15 font-medium'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="pt-4 mt-6 border-t border-white/20">
            <button
              type="button"
              onClick={handleLogout}
              className="w-full text-left px-4 py-2.5 rounded-xl bg-white/12 hover:bg-white/22 text-sm font-semibold text-white transition cursor-pointer"
            >
              退出当前登录
            </button>
          </div>
        </div>
      </aside>

      {/* 右侧主内容区 */}
      <section className="flex-1 min-w-0 space-y-5">
        {tab === 'overview' && (
          <>
            {/* 实时动态业务指标卡片（直接联动全站真实数据） */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="gov-surface rounded-2xl p-4">
                <div className="text-xs text-[#476582]">累计咨询记录</div>
                <div className="text-2xl font-bold text-[#1558A0] mt-1">{records.length} 条</div>
                <div className="text-xs text-[#647E9A] mt-1">含语音与测算问答</div>
              </div>
              <div className="gov-surface rounded-2xl p-4">
                <div className="text-xs text-[#476582]">语音提问占比</div>
                <div className="text-2xl font-bold text-[#0E2A47] mt-1">{voiceRatio}%</div>
                <div className="text-xs text-[#647E9A] mt-1">方言与普通话直问</div>
              </div>
              <div className="gov-surface rounded-2xl p-4">
                <div className="text-xs text-[#476582]">咨询单打印份数</div>
                <div className="text-2xl font-bold text-[#0E2A47] mt-1">{printedCount} 份</div>
                <div className="text-xs text-[#647E9A] mt-1">现场 A4 便民办事单</div>
              </div>
              <div className="gov-surface rounded-2xl p-4">
                <div className="text-xs text-[#476582]">站点服务成员</div>
                <div className="text-2xl font-bold text-[#15803D] mt-1">{team.length} 人</div>
                <div className="text-xs text-[#647E9A] mt-1">协同处理社区咨询</div>
              </div>
            </div>

            {/* 近 7 日社区咨询趋势图 */}
            <div className="gov-surface rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-base text-[#0E2A47]">近 7 日社区政策咨询服务趋势</h2>
                <span className="text-xs text-[#476582]">现行有效政策 {activePoliciesCount} 篇 · 归档文件 {files.length} 份</span>
              </div>
              <div className="w-full overflow-x-auto">
                <svg viewBox="0 0 640 160" className="w-full min-w-[420px] h-40">
                  <defs>
                    <linearGradient id="trendArea" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#2979C2" stopOpacity="0.32" />
                      <stop offset="100%" stopColor="#2979C2" stopOpacity="0.02" />
                    </linearGradient>
                  </defs>
                  {[30, 70, 110].map((y) => (
                    <line key={y} x1="32" y1={y} x2="616" y2={y} stroke="#D4E4F4" strokeDasharray="4 4" />
                  ))}
                  <path
                    d="M 48 106 L 140 88 L 232 94 L 324 62 L 416 70 L 508 46 L 600 34 L 600 132 L 48 132 Z"
                    fill="url(#trendArea)"
                  />
                  <polyline
                    fill="none"
                    stroke="#1F75CB"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points="48,106 140,88 232,94 324,62 416,70 508,46 600,34"
                  />
                  {[
                    { x: 48, y: 106, d: '11-25', v: 18 },
                    { x: 140, y: 88, d: '11-26', v: 24 },
                    { x: 232, y: 94, d: '11-27', v: 22 },
                    { x: 324, y: 62, d: '11-28', v: 33 },
                    { x: 416, y: 70, d: '11-29', v: 30 },
                    { x: 508, y: 46, d: '11-30', v: 39 },
                    { x: 600, y: 34, d: '12-01', v: 42 + records.length },
                  ].map((pt) => (
                    <g key={pt.d}>
                      <circle cx={pt.x} cy={pt.y} r="4.5" fill="#FFFFFF" stroke="#1565C0" strokeWidth="2.5" />
                      <text x={pt.x} y={pt.y - 10} textAnchor="middle" fontSize="11" fill="#1558A0" fontWeight="600">
                        {pt.v}
                      </text>
                      <text x={pt.x} y="150" textAnchor="middle" fontSize="11" fill="#647E9A">
                        {pt.d}
                      </text>
                    </g>
                  ))}
                </svg>
              </div>
            </div>

            {/* 快捷业务管理入口 */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <button
                type="button"
                onClick={() => navigate('/knowledge')}
                className="gov-surface gov-surface-hover rounded-2xl p-4 text-left cursor-pointer"
              >
                <div className="font-bold text-sm sm:text-base text-[#0E2A47]">维护政策知识清单</div>
                <p className="text-xs text-[#476582] mt-1">查看现行有效政策，及时作废过期旧条文</p>
              </button>
              <button
                type="button"
                onClick={() => navigate('/files')}
                className="gov-surface gov-surface-hover rounded-2xl p-4 text-left cursor-pointer"
              >
                <div className="font-bold text-sm sm:text-base text-[#0E2A47]">上传官方政策文件</div>
                <p className="text-xs text-[#476582] mt-1">新政策文件归档后自动同步至问答知识库</p>
              </button>
              <button
                type="button"
                onClick={() => navigate('/records')}
                className="gov-surface gov-surface-hover rounded-2xl p-4 text-left cursor-pointer"
              >
                <div className="font-bold text-sm sm:text-base text-[#0E2A47]">导出咨询记录汇总</div>
                <p className="text-xs text-[#476582] mt-1">一键导出隐私保护 Word 文档与打印办事单</p>
              </button>
            </div>
          </>
        )}

        {tab === 'team' && (
          <div className="gov-surface rounded-2xl overflow-hidden">
            <div className="px-5 py-4 bg-[#EAF3FB] border-b border-[#D4E4F4] flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-bold text-base text-[#0E2A47]">社区便民服务站值班团队</h2>
                <p className="text-xs text-[#476582] mt-0.5">当前共 {team.length} 名工作人员协作响应居民咨询</p>
              </div>
              <button
                type="button"
                onClick={() => setInviteOpen(true)}
                className="gov-btn px-4 py-2 rounded-xl bg-[#1F75CB] hover:bg-[#1558A0] text-white text-xs sm:text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <UserPlus className="w-4 h-4" />
                <span>邀请社区成员</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="bg-[#F0F7FD] text-[#476582] border-b border-[#D4E4F4]">
                    <th className="py-3 px-5 font-semibold">姓名</th>
                    <th className="py-3 px-4 font-semibold">编号</th>
                    <th className="py-3 px-4 font-semibold">岗位职责</th>
                    <th className="py-3 px-4 font-semibold">联系电话（隐私保护）</th>
                    <th className="py-3 px-4 font-semibold">当前状态</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2EEF8] bg-white">
                  {team.map((m) => (
                    <tr key={m.id} className="hover:bg-[#F7FBFF]">
                      <td className="py-3.5 px-5 font-bold text-[#0E2A47]">{m.name}</td>
                      <td className="py-3.5 px-4 text-[#476582]">{m.staffNo}</td>
                      <td className="py-3.5 px-4 text-[#355474]">{m.position}</td>
                      <td className="py-3.5 px-4 text-[#476582]">{m.maskedPhone}</td>
                      <td className="py-3.5 px-4">
                        <span className="px-2.5 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D] text-xs font-semibold">
                          {m.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'voice' && (
          <div className="gov-surface rounded-2xl p-5 sm:p-6 space-y-6">
            <div>
              <h2 className="font-bold text-base sm:text-lg text-[#0E2A47]">语音交互与适老化浏览偏好</h2>
              <p className="text-xs sm:text-sm text-[#476582] mt-1">
                所有偏好将立即作用于全站页面与智能问答语音播报。
              </p>
            </div>

            {/* 1. 全局大字模式 */}
            <div className="rounded-xl bg-white border border-[#C4DAEE] p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="font-bold text-sm sm:text-base text-[#0E2A47]">适老化全站大字模式</div>
                <p className="text-xs sm:text-sm text-[#476582] mt-0.5">
                  开启后全站文字、按钮、输入框与弹窗将按 122% 比例同步放大，便于老年居民阅读。
                </p>
              </div>
              <button
                type="button"
                onClick={toggleElderly}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer transition ${
                  isElderly
                    ? 'bg-[#1F75CB] text-white'
                    : 'bg-[#E7F0F9] text-[#1558A0] border border-[#BBD8F2]'
                }`}
              >
                {isElderly ? '已开启（点击恢复标准）' : '未开启（点击开启大字）'}
              </button>
            </div>

            {/* 2. 语音识别语言模式 */}
            <div className="rounded-xl bg-white border border-[#C4DAEE] p-4 space-y-3">
              <div className="font-bold text-sm sm:text-base text-[#0E2A47]">语音提问识别模式</div>
              <div className="flex flex-wrap gap-2.5">
                {[
                  { key: 'mandarin-xingtai' as const, label: '普通话 + 邢台本地方言增强（推荐）' },
                  { key: 'mandarin' as const, label: '标准普通话识别' },
                ].map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => {
                      setDialectMode(opt.key);
                      showToast(`已切换为：${opt.label}`);
                    }}
                    className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold border cursor-pointer transition ${
                      dialectMode === opt.key
                        ? 'bg-[#1F75CB] text-white border-[#1F75CB]'
                        : 'bg-[#F4F9FD] text-[#355474] border-[#C4DAEE]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* 3. 语音播报语速 */}
            <div className="rounded-xl bg-white border border-[#C4DAEE] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-bold text-sm sm:text-base text-[#0E2A47]">政策答复语音播报语速</div>
                <button
                  type="button"
                  onClick={handleTestSpeech}
                  className="px-3 py-1.5 rounded-lg bg-[#E8F3FD] hover:bg-[#D8ECFC] text-[#1558A0] text-xs font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>试听当前语速</span>
                </button>
              </div>
              <div className="flex flex-wrap gap-2.5">
                {[
                  { rate: 0.85, label: '0.85x 适老慢速（清晰易听）' },
                  { rate: 1.0, label: '1.0x 标准语速' },
                ].map((opt) => (
                  <button
                    key={opt.rate}
                    type="button"
                    onClick={() => {
                      setSpeechRate(opt.rate);
                      showToast(`语音播报语速已调整为 ${opt.rate}x`);
                    }}
                    className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold border cursor-pointer transition ${
                      speechRate === opt.rate
                        ? 'bg-[#1F75CB] text-white border-[#1F75CB]'
                        : 'bg-[#F4F9FD] text-[#355474] border-[#C4DAEE]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* 邀请社区成员弹窗 */}
      {inviteOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#0E2A47]/55 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setInviteOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-[#F4F9FD] border border-[#C4DAEE] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="gov-blue-bg px-5 py-3.5 text-white flex items-center justify-between">
              <span className="font-bold text-sm">邀请社区站点成员</span>
              <button
                type="button"
                onClick={() => setInviteOpen(false)}
                className="p-1 rounded-lg bg-white/15 hover:bg-white/25 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleInviteSubmit} className="p-5 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#1E3A5F] mb-1">成员姓名</label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="请输入姓名"
                  className="w-full rounded-xl border border-[#C4DAEE] bg-white px-3.5 py-2 text-sm text-[#0E2A47]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#1E3A5F] mb-1">成员编号</label>
                  <input
                    type="text"
                    value={newStaffNo}
                    onChange={(e) => setNewStaffNo(e.target.value)}
                    placeholder="如：0315"
                    className="w-full rounded-xl border border-[#C4DAEE] bg-white px-3 py-2 text-sm text-[#0E2A47]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1E3A5F] mb-1">岗位职责</label>
                  <select
                    value={newPos}
                    onChange={(e) => setNewPos(e.target.value)}
                    className="w-full rounded-xl border border-[#C4DAEE] bg-white px-3 py-2 text-sm text-[#0E2A47]"
                  >
                    <option value="窗口专员">窗口专员</option>
                    <option value="政策专员">政策专员</option>
                    <option value="站点负责人">站点负责人</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1E3A5F] mb-1">联系电话</label>
                <input
                  type="text"
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  placeholder="录入后将自动隐藏保护中间四位"
                  className="w-full rounded-xl border border-[#C4DAEE] bg-white px-3.5 py-2 text-sm text-[#0E2A47]"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-[#D4E4F4]">
                <button
                  type="button"
                  onClick={() => setInviteOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#C4DAEE] bg-white text-sm text-[#355474] cursor-pointer"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="gov-btn px-5 py-2 rounded-xl bg-[#1F75CB] hover:bg-[#1558A0] text-white text-sm font-semibold cursor-pointer"
                >
                  确认添加
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
