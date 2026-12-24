import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { useFetchKnowledgeBaseConfiguration } from '@/hooks/use-knowledge-request';
import { useSystemRoleAccess } from '@/hooks/use-system-role-access';
import { Header } from '@/layouts/next-header';
import { KnowledgeBaseProvider } from '@/pages/dataset/contexts/knowledge-base-context';
import { Routes } from '@/routes';
import { useTranslation } from 'react-i18next';
import { Link, Navigate, Outlet } from 'react-router';
import { SideBar } from './sidebar';

export default function DatasetWrapper() {
  const { t } = useTranslation();
  const { isAdminLike, loading: roleLoading } = useSystemRoleAccess();
  const { data, loading } = useFetchKnowledgeBaseConfiguration();

  if (roleLoading) {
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
    <KnowledgeBaseProvider knowledgeBase={data} loading={loading}>
      <section className="gov-app flex h-full min-h-0 w-full flex-col overflow-hidden">
        <Header />
        <div className="gov-page flex min-h-0 flex-1 flex-col gap-4 overflow-auto">
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbLink asChild>
                  <Link to={Routes.Datasets}>
                    {t('knowledgeDetails.dataset')}
                  </Link>
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage className="max-w-[65vw] truncate sm:max-w-sm">
                  {data.name}
                </BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
          <div className="flex min-h-0 flex-1 flex-col gap-4 lg:flex-row">
            <div className="gov-surface h-fit shrink-0 rounded-2xl lg:max-h-full lg:w-64 lg:overflow-y-auto [&>aside]:space-y-4 [&>aside]:p-4 [&>aside>div:last-child]:w-full [&>aside>div:last-child]:flex-row [&>aside>div:last-child]:flex-wrap [&>aside>div:last-child]:gap-2 [&>aside>div:last-child>button]:w-auto lg:[&>aside>div:last-child]:flex-col lg:[&>aside>div:last-child>button]:w-full">
              <SideBar />
            </div>
            <div className="gov-surface min-h-64 min-w-0 flex-1 overflow-auto rounded-2xl lg:min-h-0">
              <Outlet />
            </div>
          </div>
        </div>
      </section>
    </KnowledgeBaseProvider>
  );
}
