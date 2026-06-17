import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ConfigProvider, App as AntApp, theme } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import MainLayout from '@/layouts/MainLayout';
import LoginPage from '@/pages/login';
import DashboardPage from '@/pages/dashboard';
import CustomersPage from '@/pages/customers';
import SuppliersPage from '@/pages/suppliers';
import ContractsPage from '@/pages/contracts';
import ProjectsPage from '@/pages/projects';
import ProductsPage from '@/pages/products';
import UsersPage from '@/pages/users';

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return null;
  if (!isAuthenticated) return <Navigate to={`/login?redirect=${encodeURIComponent(window.location.pathname)}`} replace />;
  return <>{children}</>;
};

const themeConfig = {
  token: {
    colorPrimary: '#3b8cff', colorInfo: '#3b8cff',
    colorSuccess: '#52c41a', colorWarning: '#fa8c16', colorError: '#ff4d4f',
    borderRadius: 6, fontFamily: '"PingFang SC", "Microsoft YaHei", system-ui, sans-serif',
    colorBgContainer: '#ffffff', colorBgLayout: '#f5f7fa',
  },
  components: {
    Menu: { darkItemBg: 'transparent', darkItemSelectedBg: 'rgba(59,140,255,0.2)', darkItemHoverBg: 'rgba(59,140,255,0.1)' },
  },
  algorithm: theme.defaultAlgorithm,
};

const AppRoutes: React.FC = () => (
  <Routes>
    <Route path="/login" element={<LoginPage />} />
    <Route path="/" element={<ProtectedRoute><MainLayout /></ProtectedRoute>}>
      <Route index element={<DashboardPage />} />
      <Route path="customers" element={<CustomersPage />} />
      <Route path="suppliers" element={<SuppliersPage />} />
      <Route path="contracts" element={<ContractsPage />} />
      <Route path="projects" element={<ProjectsPage />} />
      <Route path="products" element={<ProductsPage />} />
      <Route path="users" element={<UsersPage />} />
    </Route>
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>
);

const App: React.FC = () => (
  <ConfigProvider theme={themeConfig} locale={zhCN}>
    <AntApp>
      <BrowserRouter>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </BrowserRouter>
    </AntApp>
  </ConfigProvider>
);

export default App;
