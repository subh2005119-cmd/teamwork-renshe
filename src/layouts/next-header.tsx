import { RAGFlowAvatar } from '@/components/ragflow-avatar';
import { LargeTextToggle } from '@/components/renshe/accessibility';
import { BrandLogo } from '@/components/renshe/brand-logo';
import { useLogout } from '@/hooks/use-login-request';
import { useSystemRoleAccess } from '@/hooks/use-system-role-access';
import { useFetchUserInfo } from '@/hooks/use-user-setting-request';
import { LogOut, Menu, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router';

export function Header() {
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const { logout } = useLogout();
  const {
    data: { avatar, nickname },
  } = useFetchUserInfo();
  const { isAdminLike, showDatasetNav, showDataManagementNav } =
    useSystemRoleAccess();

  // 管理员保留：服务大厅 / 知识库管理 / 业务统计（去掉重复的智能问答）；
  // 普通用户顶栏不显示任何中间导航端口（包括服务大厅），仅点击左上角 Logo 回首页。
  const links = isAdminLike
    ? [
        { path: '/', label: '服务大厅', active: pathname === '/' },
        ...(showDatasetNav
          ? [
              {
                path: '/datasets',
                label: '知识库管理',
                active: pathname.startsWith('/dataset'),
              },
            ]
          : []),
        ...(showDataManagementNav
          ? [
              {
                path: '/data-management',
                label: '业务统计',
                active:
                  pathname.startsWith('/data-management') ||
                  pathname.startsWith('/files'),
              },
            ]
          : []),
      ]
    : [];

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  return (
    <header className="gov-header no-print overflow-hidden">
      <div className="gov-bg-layer" aria-hidden="true" />
      <div className="gov-header-inner flex-wrap">
        <Link
          to="/"
          className="flex min-w-0 items-center gap-2.5"
          aria-label="人社服务大厅首页"
        >
          <BrandLogo className="size-9 sm:size-10" />
          <div className="min-w-0">
            <div className="text-base font-bold tracking-wide sm:text-lg">
              人社智能服务平台
            </div>
            <div className="hidden text-xs text-blue-100 sm:block">
              社区人社便民服务 · RS-RAG
            </div>
          </div>
        </Link>

        {isAdminLike && links.length > 0 && (
          <nav aria-label="主导航" className="hidden items-center gap-1 lg:flex">
            {links.map(({ path, label, active }) => (
              <Link
                key={path}
                to={path}
                className="gov-nav-link"
                aria-current={active ? 'page' : undefined}
              >
                {label}
              </Link>
            ))}
          </nav>
        )}

        <div className="flex items-center gap-2">
          <LargeTextToggle />
          {isAdminLike && (
            <>
              <Link
                to="/user-setting/profile"
                className="flex items-center gap-2 rounded-lg p-1.5 hover:bg-white/15"
                aria-label="个人中心"
              >
                <RAGFlowAvatar
                  name={nickname}
                  avatar={avatar}
                  isPerson
                  className="size-8"
                />
                <span className="hidden max-w-24 truncate text-sm xl:block">
                  {nickname || '个人中心'}
                </span>
              </Link>
              <button
                type="button"
                onClick={() => logout()}
                className="hidden rounded-lg p-2 hover:bg-white/15 sm:block"
                aria-label="退出登录"
                title="退出登录"
              >
                <LogOut className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => setMenuOpen((open) => !open)}
                className="rounded-lg p-2 hover:bg-white/15 lg:hidden"
                aria-label={menuOpen ? '收起菜单' : '展开菜单'}
                aria-expanded={menuOpen}
                aria-controls="renshe-mobile-navigation"
              >
                {menuOpen ? (
                  <X className="size-5" />
                ) : (
                  <Menu className="size-5" />
                )}
              </button>
            </>
          )}
        </div>

        {isAdminLike && menuOpen && (
          <nav
            id="renshe-mobile-navigation"
            aria-label="移动导航"
            className="flex w-full flex-wrap gap-1 border-t border-white/20 pt-2 lg:hidden"
          >
            {links.map(({ path, label, active }) => (
              <Link
                key={path}
                to={path}
                className="gov-nav-link"
                aria-current={active ? 'page' : undefined}
              >
                {label}
              </Link>
            ))}
            <button
              type="button"
              onClick={() => logout()}
              className="gov-nav-link"
            >
              退出登录
            </button>
          </nav>
        )}
      </div>
    </header>
  );
}
