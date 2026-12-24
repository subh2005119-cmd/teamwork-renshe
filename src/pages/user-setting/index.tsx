import { Link, Outlet } from 'react-router';
import { SideBar } from './sidebar';

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { useSystemRoleAccess } from '@/hooks/use-system-role-access';
import { Header } from '@/layouts/next-header';
import { cn } from '@/lib/utils';
import { Routes } from '@/routes';
import { House } from 'lucide-react';
import { Navigate } from 'react-router';
import styles from './index.module.less';
const UserSetting = () => {
  const { isAdminLike, loading } = useSystemRoleAccess();

  if (loading) {
    return (
      <section className="gov-app flex h-full items-center justify-center">
        正在校验访问权限…
      </section>
    );
  }

  if (!isAdminLike) {
    return <Navigate to={Routes.Root} replace />;
  }

  return (
    <section className="gov-app flex h-full min-h-0 flex-col overflow-hidden">
      <Header />
      <main className="min-h-0 flex-1 overflow-auto">
        <div className="gov-page flex min-h-full flex-col gap-5">
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbLink asChild>
                  <Link to={Routes.Root} className="flex items-center gap-2">
                    <House className="size-4" />
                    服务大厅
                  </Link>
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage>个人中心</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
          <div
            className={cn(
              styles.settingWrapper,
              'flex flex-1 flex-col items-stretch gap-5 sm:flex-row',
            )}
          >
            <SideBar />
            <div
              className={cn(styles.outletWrapper, 'gov-surface rounded-2xl')}
            >
              <Outlet />
            </div>
          </div>
        </div>
      </main>
    </section>
  );
};

export default UserSetting;
