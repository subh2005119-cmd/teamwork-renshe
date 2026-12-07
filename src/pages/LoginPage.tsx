import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, QrCode, UserCheck, HelpCircle, X, CheckCircle2, AlertCircle } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { useAuthStore } from '../stores/useAuthStore';
import { useUiStore } from '../stores/useUiStore';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTarget = searchParams.get('redirect') || '/';

  const { login, register, loginAsGuest, loginByQrCode } = useAuthStore();
  const { isElderly, toggleElderly, showToast } = useUiStore();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [loginType, setLoginType] = useState<'phone' | 'email'>('phone');
  const [account, setAccount] = useState('13831908866');
  const [password, setPassword] = useState('Password123');
  const [remember, setRemember] = useState(true);
  const [showPwd, setShowPwd] = useState(false);

  // 注册表单字段
  const [regName, setRegName] = useState('');
  const [regStation, setRegStation] = useState('清风社区便民服务站');
  const [regAccount, setRegAccount] = useState('');
  const [regPwd, setRegPwd] = useState('');
  const [regPwdConfirm, setRegPwdConfirm] = useState('');
  const [showRegPwd, setShowRegPwd] = useState(false);

  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [forgotModalOpen, setForgotModalOpen] = useState(false);
  const [resetPhone, setResetPhone] = useState('');
  const [resetSent, setResetSent] = useState(false);

  const switchLoginType = (type: 'phone' | 'email') => {
    setLoginType(type);
    setErrorMsg('');
    if (type === 'email' && account === '13831908866') {
      setAccount('zhangming@xingtai-hrss.gov.cn');
    } else if (type === 'phone' && account === 'zhangming@xingtai-hrss.gov.cn') {
      setAccount('13831908866');
    }
  };

  const fillDemo = () => {
    setErrorMsg('');
    setAccount(loginType === 'email' ? 'zhangming@xingtai-hrss.gov.cn' : '13831908866');
    setPassword('Password123');
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!account.trim()) {
      setErrorMsg(loginType === 'email' ? '请输入您的政务邮箱' : '请输入手机号或工号');
      return;
    }
    if (!password.trim()) {
      setErrorMsg('请输入登录密码');
      return;
    }

    setSubmitting(true);
    setTimeout(() => {
      const res = login({ loginType, account, password, remember });
      setSubmitting(false);
      if (!res.ok) {
        setErrorMsg(res.error || '登录失败，请核对账号与密码');
        return;
      }
      showToast('登录成功，欢迎进入人社智能问答系统');
      navigate(redirectTarget.startsWith('/') ? redirectTarget : '/', { replace: true });
    }, 240);
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!regName.trim()) {
      setErrorMsg('请输入您的姓名');
      return;
    }
    if (!regAccount.trim()) {
      setErrorMsg('请输入用于登录的手机号或政务邮箱');
      return;
    }
    if (regPwd.length < 6) {
      setErrorMsg('登录密码长度不能少于 6 位');
      return;
    }
    if (regPwd !== regPwdConfirm) {
      setErrorMsg('两次输入的密码不一致，请重新核对');
      return;
    }

    setSubmitting(true);
    setTimeout(() => {
      const res = register({
        name: regName,
        account: regAccount,
        password: regPwd,
        stationName: regStation,
      });
      setSubmitting(false);
      if (!res.ok) {
        setErrorMsg(res.error || '注册失败，请检查填写内容');
        return;
      }
      showToast('注册成功，已自动为您登录服务大厅');
      navigate('/', { replace: true });
    }, 260);
  };

  const handleGuestEnter = () => {
    loginAsGuest();
    showToast('已进入社区居民自助查询模式（无需账号登录）');
    navigate('/', { replace: true });
  };

  const handleQrSuccess = () => {
    loginByQrCode();
    setQrModalOpen(false);
    showToast('扫码核验通过，已登录服务大厅');
    navigate(redirectTarget.startsWith('/') ? redirectTarget : '/', { replace: true });
  };

  return (
    <div className="min-h-screen w-full flex flex-col lg:flex-row bg-[#E2EEF8]">
      {/* 左侧品牌视觉区（5/12）：经典政务蓝渐变 + 完整比例原版政务背景图 + 大号纯徽标 + 精简两行主标题 */}
      <section className="gov-blue-bg relative overflow-hidden lg:w-5/12 min-h-[260px] lg:min-h-screen flex flex-col justify-between p-7 sm:p-10 text-white">
        <div className="gov-bg-layer gov-bg-login" />
        <div className="absolute inset-0 bg-gradient-to-br from-[#1B68BA]/55 via-[#2979C2]/25 to-[#124F95]/60 pointer-events-none z-[1]" />

        {/* 左上角纯图形原版徽标（无圆框，尺寸放大） */}
        <div className="relative z-10 flex items-center gap-3.5">
          <BrandLogo size="lg" />
          <div>
            <div className="text-lg sm:text-xl font-bold tracking-wide text-white drop-shadow-xs">
              人社智能问答系统
            </div>
            <div className="text-xs sm:text-sm text-[#DCEEFF]">邢台市社区便民服务平台</div>
          </div>
        </div>

        {/* 左中极简留白主标题（无多余口号框和堆砌卡片） */}
        <div className="relative z-10 my-auto py-8 lg:py-0">
          <h1 className="text-3xl sm:text-4xl font-bold leading-snug tracking-wide text-white drop-shadow-sm">
            欢迎访问邢台市
            <br />
            人社智能问答系统
          </h1>
          <p className="mt-4 text-sm sm:text-base text-[#E4F2FF] font-normal tracking-wide">
            权威政策依据 · 语音大字便捷查 · 社区办事少跑腿
          </p>
        </div>

        {/* 底部极简版权脚注 */}
        <div className="relative z-10 text-xs text-[#CFE7FF]/90">
          邢台市人力资源和社会保障社区便民服务支持 · 咨询热线 12333
        </div>
      </section>

      {/* 右侧操作区（7/12）：柔和低眩光浅蓝灰画布 */}
      <section className="flex-1 bg-[#E7F0F9] flex flex-col justify-between p-5 sm:p-10">
        {/* 右上角：登录页即支持适老化大字模式切换 */}
        <div className="flex items-center justify-end">
          <button
            type="button"
            onClick={toggleElderly}
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-[#F4F9FD] border border-[#C4DAEE] text-[#1558A0] text-xs sm:text-sm font-semibold shadow-xs transition cursor-pointer flex items-center gap-1.5"
          >
            <span className="font-bold">Aa</span>
            <span>{isElderly ? '大字模式：已开启' : '开启大字模式'}</span>
          </button>
        </div>

        {/* 中间表单卡片 */}
        <div className="w-full max-w-md mx-auto my-6 rounded-2xl bg-[#F4F9FD] border border-[#C4DAEE] shadow-lg p-6 sm:p-8">
          <div className="mb-5">
            <h2 className="text-xl sm:text-2xl font-bold text-[#0E2A47]">
              {mode === 'login' ? '账号登录' : '注册新账号'}
            </h2>
            <p className="text-xs sm:text-sm text-[#476582] mt-1">
              {mode === 'login'
                ? '社区工作人员可登录管理政策与记录，居民亦可免登录自助查询'
                : '注册社区便民服务账号后即可使用全部政策问答与记录管理功能'}
            </p>
          </div>

          {/* 错误提示条 */}
          {errorMsg && (
            <div className="mb-4 px-3.5 py-2.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] text-xs sm:text-sm flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {mode === 'login' ? (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              {/* 登录方式切换 Tab */}
              <div className="grid grid-cols-2 p-1 rounded-xl bg-[#E2EEF8] border border-[#C4DAEE]">
                <button
                  type="button"
                  onClick={() => switchLoginType('phone')}
                  className={`py-2 rounded-lg text-xs sm:text-sm font-semibold transition cursor-pointer ${
                    loginType === 'phone'
                      ? 'bg-white text-[#1558A0] shadow-xs'
                      : 'text-[#476582] hover:text-[#0E2A47]'
                  }`}
                >
                  手机号 / 工号
                </button>
                <button
                  type="button"
                  onClick={() => switchLoginType('email')}
                  className={`py-2 rounded-lg text-xs sm:text-sm font-semibold transition cursor-pointer ${
                    loginType === 'email'
                      ? 'bg-white text-[#1558A0] shadow-xs'
                      : 'text-[#476582] hover:text-[#0E2A47]'
                  }`}
                >
                  政务邮箱
                </button>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs sm:text-sm font-semibold text-[#1E3A5F]">
                    {loginType === 'email' ? '政务邮箱' : '手机号 / 工号'}
                  </label>
                  <button
                    type="button"
                    onClick={fillDemo}
                    className="text-xs text-[#1F75CB] hover:underline font-medium cursor-pointer"
                  >
                    填入演示账号
                  </button>
                </div>
                <input
                  type="text"
                  value={account}
                  onChange={(e) => setAccount(e.target.value)}
                  placeholder={loginType === 'email' ? '例如：zhangming@xingtai-hrss.gov.cn' : '请输入手机号或工号'}
                  className="w-full rounded-xl border border-[#C4DAEE] bg-white px-3.5 py-2.5 text-sm text-[#0E2A47] placeholder:text-[#8BA3BC] focus:outline-none focus:border-[#2979C2] focus:ring-2 focus:ring-[#2979C2]/15"
                />
              </div>

              <div>
                <label className="block text-xs sm:text-sm font-semibold text-[#1E3A5F] mb-1.5">
                  登录密码
                </label>
                <div className="relative">
                  <input
                    type={showPwd ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="请输入登录密码"
                    className="w-full rounded-xl border border-[#C4DAEE] bg-white pl-3.5 pr-10 py-2.5 text-sm text-[#0E2A47] placeholder:text-[#8BA3BC] focus:outline-none focus:border-[#2979C2] focus:ring-2 focus:ring-[#2979C2]/15"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwd((v) => !v)}
                    aria-label={showPwd ? '隐藏密码' : '显示密码'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#647E9A] hover:text-[#1558A0] cursor-pointer"
                  >
                    {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs sm:text-sm">
                <label className="inline-flex items-center gap-2 text-[#355474] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                    className="rounded border-[#9BBAD6] accent-[#1F75CB]"
                  />
                  <span>记住登录状态</span>
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setResetSent(false);
                    setResetPhone(account);
                    setForgotModalOpen(true);
                  }}
                  className="text-[#1F75CB] hover:underline font-medium cursor-pointer"
                >
                  忘记密码？
                </button>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="gov-btn w-full py-3 rounded-xl bg-gradient-to-r from-[#2979C2] to-[#1565C0] hover:from-[#1F6BB3] hover:to-[#1053A0] text-white font-semibold text-sm sm:text-base shadow-md transition cursor-pointer disabled:opacity-60"
              >
                {submitting ? '正在核验账号…' : '登录进入服务大厅'}
              </button>

              {/* 扫码登录 + 社区居民免登录直入 */}
              <div className="pt-3 border-t border-[#D4E4F4] grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setQrModalOpen(true)}
                  className="py-2.5 px-3 rounded-xl bg-white hover:bg-[#EAF4FD] border border-[#C4DAEE] text-[#1558A0] text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer"
                >
                  <QrCode className="w-4 h-4" />
                  <span>扫码快速登录</span>
                </button>
                <button
                  type="button"
                  onClick={handleGuestEnter}
                  className="py-2.5 px-3 rounded-xl bg-[#E8F3FD] hover:bg-[#D8ECFC] border border-[#9EC6EB] text-[#1558A0] text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer"
                >
                  <UserCheck className="w-4 h-4" />
                  <span>居民免登录查询</span>
                </button>
              </div>

              {/* 保留「注册新账号」入口 */}
              <div className="text-center text-xs sm:text-sm text-[#476582] pt-2">
                还没有账号？
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setErrorMsg('');
                  }}
                  className="ml-1 text-[#1F75CB] hover:underline font-semibold cursor-pointer"
                >
                  注册新账号
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs sm:text-sm font-semibold text-[#1E3A5F] mb-1">
                  真实姓名
                </label>
                <input
                  type="text"
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  placeholder="请输入您的姓名"
                  className="w-full rounded-xl border border-[#C4DAEE] bg-white px-3.5 py-2.5 text-sm text-[#0E2A47] focus:outline-none focus:border-[#2979C2]"
                />
              </div>

              <div>
                <label className="block text-xs sm:text-sm font-semibold text-[#1E3A5F] mb-1">
                  所属社区便民服务站
                </label>
                <input
                  type="text"
                  value={regStation}
                  onChange={(e) => setRegStation(e.target.value)}
                  placeholder="例如：清风社区便民服务站"
                  className="w-full rounded-xl border border-[#C4DAEE] bg-white px-3.5 py-2.5 text-sm text-[#0E2A47] focus:outline-none focus:border-[#2979C2]"
                />
              </div>

              <div>
                <label className="block text-xs sm:text-sm font-semibold text-[#1E3A5F] mb-1">
                  手机号或政务邮箱
                </label>
                <input
                  type="text"
                  value={regAccount}
                  onChange={(e) => setRegAccount(e.target.value)}
                  placeholder="用于后续账号密码登录"
                  className="w-full rounded-xl border border-[#C4DAEE] bg-white px-3.5 py-2.5 text-sm text-[#0E2A47] focus:outline-none focus:border-[#2979C2]"
                />
              </div>

              <div>
                <label className="block text-xs sm:text-sm font-semibold text-[#1E3A5F] mb-1">
                  设置登录密码（不少于 6 位）
                </label>
                <div className="relative">
                  <input
                    type={showRegPwd ? 'text' : 'password'}
                    value={regPwd}
                    onChange={(e) => setRegPwd(e.target.value)}
                    placeholder="请输入登录密码"
                    className="w-full rounded-xl border border-[#C4DAEE] bg-white pl-3.5 pr-10 py-2.5 text-sm text-[#0E2A47] focus:outline-none focus:border-[#2979C2]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowRegPwd((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#647E9A] hover:text-[#1558A0] cursor-pointer"
                  >
                    {showRegPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs sm:text-sm font-semibold text-[#1E3A5F] mb-1">
                  确认登录密码
                </label>
                <input
                  type={showRegPwd ? 'text' : 'password'}
                  value={regPwdConfirm}
                  onChange={(e) => setRegPwdConfirm(e.target.value)}
                  placeholder="请再次输入密码"
                  className="w-full rounded-xl border border-[#C4DAEE] bg-white px-3.5 py-2.5 text-sm text-[#0E2A47] focus:outline-none focus:border-[#2979C2]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="gov-btn w-full py-3 rounded-xl bg-gradient-to-r from-[#2979C2] to-[#1565C0] hover:from-[#1F6BB3] hover:to-[#1053A0] text-white font-semibold text-sm sm:text-base shadow-md transition cursor-pointer disabled:opacity-60"
              >
                {submitting ? '正在提交注册…' : '完成注册并登录'}
              </button>

              <div className="text-center text-xs sm:text-sm text-[#476582] pt-2">
                已有账号？
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setErrorMsg('');
                  }}
                  className="ml-1 text-[#1F75CB] hover:underline font-semibold cursor-pointer"
                >
                  返回账号登录
                </button>
              </div>
            </form>
          )}
        </div>

        <div className="text-center text-xs text-[#647E9A]">
          演示账号：<code className="px-1.5 py-0.5 rounded bg-white border border-[#C4DAEE] text-[#1558A0]">13831908866</code>{' '}
          / 密码：<code className="px-1.5 py-0.5 rounded bg-white border border-[#C4DAEE] text-[#1558A0]">Password123</code>
        </div>
      </section>

      {/* 扫码登录弹窗 */}
      {qrModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#0E2A47]/55 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setQrModalOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-[#F4F9FD] border border-[#C4DAEE] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="gov-blue-bg px-5 py-3.5 text-white flex items-center justify-between">
              <span className="font-bold text-sm">微信 / 电子社保卡扫码登录</span>
              <button
                type="button"
                onClick={() => setQrModalOpen(false)}
                className="p-1 rounded-lg bg-white/15 hover:bg-white/25 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 flex flex-col items-center text-center space-y-4">
              <div className="w-44 h-44 rounded-2xl bg-white border-2 border-[#C4DAEE] p-3 flex items-center justify-center shadow-inner">
                <svg viewBox="0 0 120 120" className="w-full h-full text-[#0E2A47]" fill="currentColor">
                  <rect x="6" y="6" width="32" height="32" rx="4" fill="none" stroke="currentColor" strokeWidth="6" />
                  <rect x="15" y="15" width="14" height="14" rx="2" />
                  <rect x="82" y="6" width="32" height="32" rx="4" fill="none" stroke="currentColor" strokeWidth="6" />
                  <rect x="91" y="15" width="14" height="14" rx="2" />
                  <rect x="6" y="82" width="32" height="32" rx="4" fill="none" stroke="currentColor" strokeWidth="6" />
                  <rect x="15" y="91" width="14" height="14" rx="2" />
                  <rect x="48" y="10" width="8" height="8" />
                  <rect x="62" y="10" width="8" height="16" />
                  <rect x="48" y="28" width="16" height="8" />
                  <rect x="10" y="50" width="18" height="8" />
                  <rect x="36" y="48" width="22" height="22" rx="4" fill="#1F75CB" />
                  <rect x="66" y="48" width="12" height="8" />
                  <rect x="86" y="48" width="24" height="8" />
                  <rect x="66" y="64" width="24" height="8" />
                  <rect x="98" y="64" width="12" height="18" />
                  <rect x="48" y="82" width="14" height="14" />
                  <rect x="70" y="82" width="20" height="10" />
                  <rect x="48" y="102" width="28" height="10" />
                  <rect x="84" y="98" width="26" height="14" />
                </svg>
              </div>
              <p className="text-xs sm:text-sm text-[#476582]">
                请使用“电子社保卡”或微信扫一扫完成身份核验（本地演示可直接点击下方确认）
              </p>
              <button
                type="button"
                onClick={handleQrSuccess}
                className="gov-btn w-full py-2.5 rounded-xl bg-[#1F75CB] hover:bg-[#1558A0] text-white text-sm font-semibold cursor-pointer"
              >
                模拟扫码确认登录
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 忘记密码弹窗 */}
      {forgotModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#0E2A47]/55 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setForgotModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-[#F4F9FD] border border-[#C4DAEE] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="gov-blue-bg px-5 py-3.5 text-white flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold text-sm">
                <HelpCircle className="w-4 h-4" />
                <span>找回或重置登录密码</span>
              </div>
              <button
                type="button"
                onClick={() => setForgotModalOpen(false)}
                className="p-1 rounded-lg bg-white/15 hover:bg-white/25 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              {resetSent ? (
                <div className="rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] p-4 text-sm text-[#166534] flex items-start gap-2.5">
                  <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5 text-[#15803D]" />
                  <div>
                    <div className="font-semibold">重置申请已提交</div>
                    <p className="text-xs mt-1 leading-relaxed">
                      系统已向账号 <strong>{resetPhone}</strong> 对应的社区站点管理员发送密码重置提醒；演示环境请使用默认密码 <strong>Password123</strong> 登录。
                    </p>
                  </div>
                </div>
              ) : (
                <>
                  <p className="text-xs sm:text-sm text-[#476582] leading-relaxed">
                    请输入您的手机号或政务邮箱，提交后将发送验证码或通知社区服务站管理员协助重置密码。
                  </p>
                  <input
                    type="text"
                    value={resetPhone}
                    onChange={(e) => setResetPhone(e.target.value)}
                    placeholder="请输入注册手机号或政务邮箱"
                    className="w-full rounded-xl border border-[#C4DAEE] bg-white px-3.5 py-2.5 text-sm text-[#0E2A47]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!resetPhone.trim()) return;
                      setResetSent(true);
                    }}
                    className="gov-btn w-full py-2.5 rounded-xl bg-[#1F75CB] hover:bg-[#1558A0] text-white text-sm font-semibold cursor-pointer"
                  >
                    发送重置申请
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
