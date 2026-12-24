/* eslint-disable check-file/folder-naming-convention -- Jest test discovery uses __tests__. */
/* eslint-env jest */
import { AccessibilityProvider } from '@/components/renshe/accessibility';
import { useFetchUserInfo } from '@/hooks/use-user-setting-request';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { Header } from '../next-header';

jest.mock('@/hooks/use-user-setting-request', () => ({
  useFetchUserInfo: jest.fn(),
}));
jest.mock('@/hooks/use-login-request', () => ({
  useLogout: () => ({ logout: jest.fn() }),
}));

const mockUseFetchUserInfo = jest.mocked(useFetchUserInfo);

function renderHeader(systemRole: string, pathname = '/') {
  mockUseFetchUserInfo.mockReturnValue({
    data: { nickname: '测试用户', system_role: systemRole },
    loading: false,
  } as ReturnType<typeof useFetchUserInfo>);

  return render(
    <MemoryRouter initialEntries={[pathname]}>
      <AccessibilityProvider>
        <Header />
      </AccessibilityProvider>
    </MemoryRouter>,
  );
}

describe('government header navigation', () => {
  it('hides all top navigation links, profile, and logout for regular users while keeping large-text toggle', () => {
    renderHeader('user');
    expect(
      screen.queryByRole('navigation', { name: '主导航' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: '个人中心' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: '退出登录' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: '展开菜单' }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /大字模式/ })).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: '人社服务大厅首页' }),
    ).toHaveAttribute('href', '/');
  });

  it.each(['admin', 'super_admin'])(
    'shows service hall, datasets, and business stats without redundant chat link for %s',
    (role) => {
      renderHeader(role);
      const navigation = within(
        screen.getByRole('navigation', { name: '主导航' }),
      );
      expect(
        navigation.getByRole('link', { name: '服务大厅' }),
      ).toHaveAttribute('href', '/');
      expect(
        navigation.queryByRole('link', { name: '智能问答' }),
      ).not.toBeInTheDocument();
      expect(
        navigation.getByRole('link', { name: '知识库管理' }),
      ).toHaveAttribute('href', '/datasets');
      expect(
        navigation.getByRole('link', { name: '业务统计' }),
      ).toHaveAttribute('href', '/data-management');
      expect(screen.getByRole('link', { name: '个人中心' })).toHaveAttribute(
        'href',
        '/user-setting/profile',
      );
    },
  );

  it('keeps admin business statistics available and active in both navigation menus', () => {
    renderHeader('admin', '/data-management');
    expect(screen.getByRole('link', { name: '业务统计' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    fireEvent.click(screen.getByRole('button', { name: '展开菜单' }));
    const navigation = within(
      screen.getByRole('navigation', { name: '移动导航' }),
    );
    expect(navigation.getByRole('link', { name: '业务统计' })).toHaveAttribute(
      'href',
      '/data-management',
    );
  });
});
