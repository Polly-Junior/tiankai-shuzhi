import React, { useState } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { Layout, Menu, Button, Dropdown, Avatar, Modal, Form, Input, App } from 'antd';
import {
  DashboardOutlined, TeamOutlined, ShopOutlined, FileTextOutlined, ProjectOutlined, AppstoreOutlined,
  UserOutlined, LogoutOutlined, KeyOutlined, MenuFoldOutlined, MenuUnfoldOutlined, SettingOutlined,
} from '@ant-design/icons';
import { useAuth } from '@/contexts/AuthContext';
import { authApi } from '@/api/auth';
import Logo from '@/components/Logo';

const { Header, Sider, Content } = Layout;

const menuItems = [
  { key: '/', icon: <DashboardOutlined />, label: '工作台' },
  { key: 'crm', icon: <TeamOutlined />, label: '客户管理', children: [{ key: '/customers', label: '客户列表' }, { key: '/suppliers', label: '供应商管理' }, { key: '/contracts', label: '合同管理' }] },
  { key: '/projects', icon: <ProjectOutlined />, label: '项目管理' },
  { key: '/products', icon: <AppstoreOutlined />, label: 'AI产品中心' },
];

const adminItems = [...menuItems, { type: 'divider' as const }, { key: 'system', icon: <SettingOutlined />, label: '系统管理', children: [{ key: '/users', label: '用户管理' }] }];

const MainLayout: React.FC = () => {
  const [collapsed, setCollapsed] = useState(false);
  const [pwdOpen, setPwdOpen] = useState(false);
  const [pwdForm] = Form.useForm();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout, hasRole } = useAuth();
  const { message } = App.useApp();

  const isAdmin = hasRole('super_admin', 'admin');
  const items = isAdmin ? adminItems : menuItems;
  const selectedKeys = [location.pathname];
  const openKeys = location.pathname.startsWith('/customers') || location.pathname.startsWith('/suppliers') || location.pathname.startsWith('/contracts') ? ['crm'] : location.pathname.startsWith('/users') ? ['system'] : ['/'];

  const handleLogout = () => {
    Modal.confirm({ title: '确认退出', content: '确定要退出登录吗？', onOk: async () => { await logout(); navigate('/login'); } });
  };

  const roleLabel: Record<string, string> = { super_admin: '超级管理员', admin: '管理员', manager: '项目经理', staff: '员工' };

  const userMenu = {
    items: [
      { key: 'info', icon: <UserOutlined />, label: `${user?.real_name} (${roleLabel[user?.role || '']})` },
      { type: 'divider' as const },
      { key: 'password', icon: <KeyOutlined />, label: '修改密码', onClick: () => setPwdOpen(true) },
      { type: 'divider' as const },
      { key: 'logout', icon: <LogoutOutlined />, label: '退出登录', danger: true, onClick: handleLogout },
    ],
  };

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider trigger={null} collapsible collapsed={collapsed} width={220}
        style={{ background: 'linear-gradient(180deg, #001529 0%, #002140 100%)', borderRight: '1px solid rgba(59,140,255,0.1)' }}>
        <div style={{ height: 64, display: 'flex', alignItems: 'center', justifyContent: 'center', borderBottom: '1px solid rgba(59,140,255,0.15)' }}>
          <Logo collapsed={collapsed} />
        </div>
        <Menu theme="dark" mode="inline" selectedKeys={selectedKeys} defaultOpenKeys={openKeys} items={items} onClick={({ key }) => navigate(key)} style={{ background: 'transparent', borderRight: 0, marginTop: 8 }} />
      </Sider>
      <Layout>
        <Header style={{ padding: '0 24px', background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'space-between', boxShadow: '0 1px 4px rgba(0,0,0,0.06)', height: 64 }}>
          <Button type="text" icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />} onClick={() => setCollapsed(!collapsed)} />
          <Dropdown menu={userMenu} placement="bottomRight">
            <div style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Avatar style={{ background: '#3b8cff' }} icon={<UserOutlined />} />
              <span>{user?.real_name}</span>
            </div>
          </Dropdown>
        </Header>
        <Content style={{ margin: 16, padding: 24, background: '#fff', borderRadius: 8, minHeight: 280 }}>
          <Outlet />
        </Content>
      </Layout>
      <Modal title="修改密码" open={pwdOpen} onOk={async () => {
        try {
          const v = await pwdForm.validateFields();
          await authApi.changePassword(v.oldPassword, v.newPassword);
          message.success('密码修改成功'); setPwdOpen(false); pwdForm.resetFields();
        } catch { }
      }} onCancel={() => { setPwdOpen(false); pwdForm.resetFields(); }} destroyOnClose>
        <Form form={pwdForm} layout="vertical" style={{ marginTop: 16 }}>
          <Form.Item name="oldPassword" label="旧密码" rules={[{ required: true, message: '请输入旧密码' }]}><Input.Password /></Form.Item>
          <Form.Item name="newPassword" label="新密码" rules={[{ required: true, min: 6, message: '密码长度不能少于6位' }]}><Input.Password /></Form.Item>
          <Form.Item name="confirmPassword" label="确认新密码" dependencies={['newPassword']} rules={[{ required: true }, ({ getFieldValue }) => ({ validator(_, v) { return v && v === getFieldValue('newPassword') ? Promise.resolve() : Promise.reject('两次输入的密码不一致'); } })]}><Input.Password /></Form.Item>
        </Form>
      </Modal>
    </Layout>
  );
};

export default MainLayout;
