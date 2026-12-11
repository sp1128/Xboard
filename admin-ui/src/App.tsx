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
