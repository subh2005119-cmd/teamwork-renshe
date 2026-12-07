import React, { useEffect } from 'react';
import { createBrowserRouter, createHashRouter, Navigate, useLocation, type RouteObject } from 'react-router-dom';
import { AppShellLayout } from './components/AppShellLayout';
import { LoginPage } from './pages/LoginPage';
import { ServiceHubPage } from './pages/ServiceHubPage';
import { ChatPage } from './pages/ChatPage';
import { KnowledgeManagePage } from './pages/KnowledgeManagePage';
import { FileArchivePage } from './pages/FileArchivePage';
import { AuditRecordsPage } from './pages/AuditRecordsPage';
import { ProfileCenterPage } from './pages/ProfileCenterPage';
import { useAuthStore } from './stores/useAuthStore';
import { useUiStore } from './stores/useUiStore';

/**
 * 基础登录守卫：未登录用户访问受保护页面时，自动记住目标路径并跳转至 /login
 */
const RequireAuth: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const user = useAuthStore((s) => s.user);
  const location = useLocation();
  if (!user) {
    const redirect = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?redirect=${redirect}`} replace />;
  }
  return <>{children}</>;
};

/**
 * 工作人员权限守卫：居民免登录访客访问后台管理页时，友好拦截回服务大厅
 */
const RequireStaff: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const user = useAuthStore((s) => s.user);
  const showToast = useUiStore((s) => s.showToast);
  const isGuest = !user || user.role === 'guest';

  useEffect(() => {
    if (isGuest) {
      showToast('该后台管理模块仅限社区工作人员登录后使用');
    }
  }, [isGuest, showToast]);

  if (isGuest) {
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
};

const routes: RouteObject[] = [
  {
    path: '/login',
    element: <LoginPage />,
  },
  {
    path: '/',
    element: (
      <RequireAuth>
        <AppShellLayout />
      </RequireAuth>
    ),
    children: [
      { index: true, element: <ServiceHubPage /> },
      { path: 'chat', element: <ChatPage /> },
      {
        path: 'knowledge',
        element: (
          <RequireStaff>
            <KnowledgeManagePage />
          </RequireStaff>
        ),
      },
      {
        path: 'files',
        element: (
          <RequireStaff>
            <FileArchivePage />
          </RequireStaff>
        ),
      },
      { path: 'records', element: <AuditRecordsPage /> },
      {
        path: 'profile',
        element: (
          <RequireStaff>
            <ProfileCenterPage />
          </RequireStaff>
        ),
      },
    ],
  },
  {
    path: '*',
    element: <Navigate to="/" replace />,
  },
];

const useHashRouter = import.meta.env.VITE_USE_HASH_ROUTER === 'true';

export const router = useHashRouter
  ? createHashRouter(routes)
  : createBrowserRouter(routes, { basename: import.meta.env.BASE_URL });
