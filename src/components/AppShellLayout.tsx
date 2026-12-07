import React, { useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { useAuthStore } from '../stores/useAuthStore';
import { useUiStore } from '../stores/useUiStore';
import { useDataStore } from '../stores/useDataStore';
import { VoiceRecorderModal } from './VoiceRecorderModal';
import { BenefitCalcModal } from './BenefitCalcModal';
import { GuideChecklistModal } from './GuideChecklistModal';
import { ConsultationPrintSheet } from './ConsultationPrintSheet';

interface SubHeaderMeta {
  title: string;
  desc?: string;
}

const SUB_META: Record<string, SubHeaderMeta> = {
  '/chat': { title: '人社智能问答', desc: '选择下方业务分类查看常见问题，或直接打字与语音提问' },
  '/knowledge': { title: '人社政策知识库管理', desc: '搜索与管理本地政策知识清单，支持发布新规时作废旧条文' },
  '/files': { title: '人社官方政策文件管理', desc: '归档 PDF/Word/Excel 正式政策文件并一键解析入库' },
  '/records': { title: '咨询记录与打印中心', desc: '自动隐藏保护个人隐私信息，支持现场打印咨询单与导出 Word' },
  '/profile': { title: '个人账号中心' },
};

export const AppShellLayout: React.FC = () => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const { isElderly, toggleElderly, toastMessage } = useUiStore();
  const startNewSession = useDataStore((s) => s.startNewSession);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isGuest = !user || user.role === 'guest';
  const isHub = pathname === '/';
  const subMeta = SUB_META[pathname];

  const navLinks = isGuest
    ? [
        { path: '/', label: '服务大厅' },
        { path: '/chat', label: '智能问答' },
        { path: '/records', label: '记录与打印' },
      ]
    : [
        { path: '/', label: '服务大厅' },
        { path: '/chat', label: '智能问答' },
        { path: '/knowledge', label: '政策知识库' },
        { path: '/files', label: '文件管理' },
        { path: '/records', label: '记录与打印' },
      ];

  const handleNav = (path: string) => {
    setMobileMenuOpen(false);
    if (path === '/chat' && pathname !== '/chat') {
      startNewSession();
    }
    navigate(path);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#E2EEF8] text-[#0E2A47]">
      {/* 顶部一体化政务蓝通栏：自然截取原版背景图上沿，不压缩比例 */}
      <header className="no-print gov-blue-bg text-white relative overflow-hidden shadow-md">
        <div className={`gov-bg-layer ${isHub ? 'gov-bg-top-slice' : 'gov-bg-header-strip'}`} />
        <div className="absolute inset-0 bg-gradient-to-r from-[#1A65B8]/50 via-[#2979C2]/22 to-[#155AA8]/45 pointer-events-none z-[1]" />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          {/* 左上角：大号纯图案原版徽标（无圆框） */}
          <button
            type="button"
            onClick={() => handleNav('/')}
            className="flex items-center gap-3 text-left shrink-0 cursor-pointer group"
          >
            <BrandLogo size="md" className="transition-transform group-hover:scale-[1.03]" />
            <div>
              <div className="font-bold text-white text-base sm:text-lg tracking-wide leading-tight drop-shadow-xs">
                人社智能问答系统
              </div>
              <div className="text-xs text-[#DCEEFF]">邢台社区便民服务平台</div>
            </div>
          </button>

          {/* 中间主模块导航（桌面端） */}
          <nav className="hidden lg:flex items-center gap-1" aria-label="主功能导航">
            {navLinks.map((item) => {
              const active = pathname === item.path;
              return (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => handleNav(item.path)}
                  className={`px-3.5 py-2 rounded-lg text-sm transition cursor-pointer ${
                    active
                      ? 'bg-white/24 text-white font-semibold border border-white/30 backdrop-blur-sm'
                      : 'text-[#E4F2FF] hover:bg-white/14 font-medium'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* 右上角固定区：大字模式 + 登录人 + 窄屏菜单按钮 */}
          <div className="flex items-center gap-2 shrink-0 ml-auto lg:ml-0">
            <button
              type="button"
              onClick={toggleElderly}
              className="px-3 py-1.5 rounded-lg bg-white/18 hover:bg-white/28 border border-white/30 text-white text-xs font-semibold backdrop-blur-sm transition cursor-pointer flex items-center gap-1"
            >
              <span className="font-bold">Aa</span>
              <span>{isElderly ? '大字模式：开' : '大字模式'}</span>
            </button>

            {isGuest ? (
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/20 hover:bg-white/30 border border-white/35 backdrop-blur-sm text-xs font-semibold text-white transition cursor-pointer"
              >
                <span>访客自助 · 去登录</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleNav('/profile')}
                title="进入个人账号中心"
                className="flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full bg-white/20 hover:bg-white/30 border border-white/35 backdrop-blur-sm transition cursor-pointer"
              >
                <span className="w-7 h-7 rounded-full bg-white text-[#1565C0] text-xs font-bold flex items-center justify-center">
                  {user.name.slice(0, 1)}
                </span>
                <span className="text-xs font-semibold text-white hidden sm:inline">
                  {user.name} · {user.stationName.replace('便民服务站', '')}
                </span>
              </button>
            )}

            {/* 窄屏 / 平板导航展开按钮（修复小屏无法跨模块跳转问题） */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="展开导航菜单"
              className="lg:hidden p-2 rounded-lg bg-white/16 hover:bg-white/26 border border-white/25 text-white cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* 窄屏展开式模块导航条 */}
        {mobileMenuOpen && (
          <div className="lg:hidden relative z-10 border-t border-white/15 px-4 py-2.5 flex flex-wrap gap-1.5 bg-[#155AA8]/75 backdrop-blur-sm">
            {navLinks.map((item) => {
              const active = pathname === item.path;
              return (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => handleNav(item.path)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    active ? 'bg-white text-[#1558A0]' : 'bg-white/14 text-white hover:bg-white/24'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        )}

        {/* 非服务大厅页的顶部精简页眉条（与顶栏共享同一张无压缩上沿背景图） */}
        {!isHub && subMeta && (
          <div className="relative z-10 border-t border-white/15">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="w-1.5 h-5 rounded-full bg-[#BAE6FD]" />
                <div>
                  <h1 className="font-bold text-white text-base sm:text-lg leading-tight drop-shadow-xs">
                    {subMeta.title}
                  </h1>
                  {subMeta.desc && <p className="text-xs text-[#DCEEFF] mt-0.5">{subMeta.desc}</p>}
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleNav('/')}
                className="px-3 py-1.5 rounded-lg bg-white/18 hover:bg-white/28 border border-white/30 text-white text-xs font-semibold backdrop-blur-sm cursor-pointer shrink-0"
              >
                ← 返回服务大厅
              </button>
            </div>
          </div>
        )}
      </header>

      {/* 页面主内容 */}
      <main className="flex-1 flex flex-col">
        <Outlet />
      </main>

      {/* 全局弹窗组件（语音录音、待遇测算、办事指引、A4 打印单） */}
      <VoiceRecorderModal />
      <BenefitCalcModal />
      <GuideChecklistModal />
      <ConsultationPrintSheet />

      {/* 全局轻提示 Toast */}
      {toastMessage && (
        <div className="no-print fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-xl bg-[#0E2A47] text-white text-xs sm:text-sm font-medium shadow-xl max-w-[90vw] text-center">
          {toastMessage}
        </div>
      )}
    </div>
  );
};
