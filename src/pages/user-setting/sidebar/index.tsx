import ThemeToggle from '@/components/theme-toggle';
import { Button } from '@/components/ui/button';
import { Domain } from '@/constants/common';
import { useLogout } from '@/hooks/use-login-request';
import { useSystemRoleAccess } from '@/hooks/use-system-role-access';
import {
  useFetchSystemVersion,
  useFetchUserInfo,
} from '@/hooks/use-user-setting-request';
import { Routes } from '@/routes';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';

export function SideBar() {
  const { pathname } = useLocation();
  const { data: userInfo } = useFetchUserInfo();
  const { version, fetchSystemVersion } = useFetchSystemVersion();
  const { showUserSettingMcp, showUserSettingModel } = useSystemRoleAccess();
  const { t } = useTranslation();
  useEffect(() => {
    if (location.host !== Domain) {
      fetchSystemVersion();
    }
  }, [fetchSystemVersion]);
  const { logout } = useLogout();
  const menuItems = [
    { label: t('setting.profile'), key: Routes.Profile },
    { label: t('setting.team'), key: Routes.Team },
    ...(showUserSettingModel
      ? [{ label: t('setting.model'), key: Routes.Model }]
      : []),
    ...(showUserSettingMcp ? [{ label: 'MCP', key: Routes.Mcp }] : []),
  ];

  return (
    <aside className="gov-settings-sidebar p-4 sm:min-h-[30rem]">
      <div className="mb-4 border-b border-white/20 px-2 pb-4">
        <h1 className="text-lg font-bold tracking-wide">个人中心</h1>
        <p className="mt-3 break-words text-sm font-semibold">
          {userInfo?.nickname || userInfo?.email}
        </p>
        <p className="mt-1 break-all text-xs text-blue-100">
          {userInfo?.email}
        </p>
      </div>
      <nav className="flex-1 gap-1.5 space-y-1.5" aria-label="个人中心菜单">
        {menuItems.map((item) => {
          const href = `${Routes.UserSetting}${item.key}`;
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={item.key}
              to={href}
              aria-current={active ? 'page' : undefined}
              className="gov-settings-link"
            >
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-5 border-t border-white/20 pt-4">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 px-2 text-xs text-blue-100">
          <span>{version}</span>
          <ThemeToggle />
        </div>
        <Button
          variant="ghost"
          className="w-full border border-white/30 bg-white/10 text-white hover:bg-white/20 hover:text-white"
          onClick={() => {
            logout();
          }}
        >
          {t('setting.logout')}
        </Button>
      </div>
    </aside>
  );
}
