import { lazy, Suspense } from 'react';
import { createHashRouter, Navigate, Outlet, RouterProvider } from 'react-router-dom';
import { AuthProvider, useAuth } from './lib/auth';
import { ThemeProvider } from './lib/theme';
import { FeedbackProvider } from './components/feedback';
import { Layout } from './components/Layout';
import { Empty, Spinner } from './components/ui';
import { LoginPage } from './pages/Login';

const DashboardPage = lazy(() => import('./pages/Dashboard'));
const UsersPage = lazy(() => import('./pages/users/UsersPage'));
const OrdersPage = lazy(() => import('./pages/orders/OrdersPage'));
const PlansPage = lazy(() => import('./pages/plans/PlansPage'));
const NodesPage = lazy(() => import('./pages/servers/NodesPage'));
const MachinesPage = lazy(() => import('./pages/servers/MachinesPage'));
const GroupsPage = lazy(() => import('./pages/servers/GroupsPage'));
const RoutesPage = lazy(() => import('./pages/servers/RoutesPage'));
const TicketsPage = lazy(() => import('./pages/tickets/TicketsPage'));
const NoticesPage = lazy(() => import('./pages/content/NoticesPage'));
const KnowledgePage = lazy(() => import('./pages/content/KnowledgePage'));
const CouponsPage = lazy(() => import('./pages/finance/CouponsPage'));
const GiftCardsPage = lazy(() => import('./pages/finance/giftCards/GiftCardsPage'));
const TrafficResetPage = lazy(() => import('./pages/users/TrafficResetPage'));
const InviteRewardsPage = lazy(() => import('./pages/users/InviteRewardsPage'));
const SettingsPage = lazy(() => import('./pages/settings/SettingsPage'));
const PaymentsPage = lazy(() => import('./pages/system/PaymentsPage'));
const ThemesPage = lazy(() => import('./pages/system/ThemesPage'));
const PluginsPage = lazy(() => import('./pages/system/PluginsPage'));
const MailTemplatesPage = lazy(() => import('./pages/system/MailTemplatesPage'));
const SystemPage = lazy(() => import('./pages/system/SystemPage'));

function Protected() {
  const { token } = useAuth();
  if (!token) return <LoginPage />;
  return (
    <Layout>
      <Suspense fallback={<Spinner />}>
        <Outlet />
      </Suspense>
    </Layout>
  );
}

// 用哈希路由：Laravel 只需要为 /{secure_path}/next 一个地址返回页面
const router = createHashRouter([
  {
    element: <Protected />,
    children: [
      { path: '/', element: <DashboardPage /> },
      { path: '/users', element: <UsersPage /> },
      { path: '/orders', element: <OrdersPage /> },
      { path: '/plans', element: <PlansPage /> },
      { path: '/nodes', element: <NodesPage /> },
      { path: '/machines', element: <MachinesPage /> },
      { path: '/server-groups', element: <GroupsPage /> },
      { path: '/routes', element: <RoutesPage /> },
      { path: '/tickets', element: <TicketsPage /> },
      { path: '/notices', element: <NoticesPage /> },
      { path: '/knowledge', element: <KnowledgePage /> },
      { path: '/coupons', element: <CouponsPage /> },
      { path: '/gift-cards', element: <GiftCardsPage /> },
      { path: '/traffic-reset-logs', element: <TrafficResetPage /> },
      { path: '/invite-rewards', element: <InviteRewardsPage /> },
      { path: '/settings', element: <Navigate to="/settings/site" replace /> },
      { path: '/settings/:section', element: <SettingsPage /> },
      { path: '/payments', element: <PaymentsPage /> },
      { path: '/themes', element: <ThemesPage /> },
      { path: '/plugins', element: <PluginsPage /> },
      { path: '/mail-templates', element: <MailTemplatesPage /> },
      { path: '/system', element: <SystemPage /> },
      { path: '/sign-in', element: <Navigate to="/" replace /> },
      { path: '*', element: <Empty title="页面不存在" description="请从左侧菜单进入" /> },
    ],
  },
]);

export function App() {
  return (
    <ThemeProvider>
      <FeedbackProvider>
        <AuthProvider>
          <RouterProvider router={router} />
        </AuthProvider>
      </FeedbackProvider>
    </ThemeProvider>
  );
}
