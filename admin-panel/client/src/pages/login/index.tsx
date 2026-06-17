import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Form, Input, Button, Card, Typography, message } from 'antd';
import { UserOutlined, LockOutlined } from '@ant-design/icons';
import { useAuth } from '@/contexts/AuthContext';
import Logo from '@/components/Logo';
import type { LoginRequest } from '@/types';

const { Title, Text } = Typography;

const LoginPage: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const onFinish = async (values: LoginRequest) => {
    setLoading(true);
    try {
      await login(values);
      message.success('登录成功');
      navigate(searchParams.get('redirect') || '/', { replace: true });
    } catch { } finally { setLoading(false); }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg, #001529 0%, #003366 30%, #0a1628 60%, #001529 100%)', position: 'relative', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at 20% 50%, rgba(59,140,255,0.08) 0%, transparent 70%), radial-gradient(ellipse at 80% 20%, rgba(125,216,255,0.06) 0%, transparent 70%)' }} />
      <Card style={{ width: 420, borderRadius: 16, boxShadow: '0 20px 60px rgba(0,0,0,0.4), 0 0 80px rgba(59,140,255,0.1)', background: 'rgba(255,255,255,0.95)', backdropFilter: 'blur(10px)', border: '1px solid rgba(59,140,255,0.15)' }} bodyStyle={{ padding: '40px 36px' }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <Logo size={56} collapsed />
          <Title level={3} style={{ margin: '14px 0 4px', color: '#3b8cff' }}>天开数智</Title>
          <Text type="secondary" style={{ fontSize: 13 }}>后台管理系统 · 赋能AI数字化转型</Text>
        </div>
        <Form name="login" onFinish={onFinish} size="large" initialValues={{ username: 'admin', password: 'admin123' }}>
          <Form.Item name="username" rules={[{ required: true, message: '请输入用户名' }]}>
            <Input prefix={<UserOutlined style={{ opacity: 0.4 }} />} placeholder="用户名" autoComplete="username" />
          </Form.Item>
          <Form.Item name="password" rules={[{ required: true, message: '请输入密码' }]}>
            <Input.Password prefix={<LockOutlined style={{ opacity: 0.4 }} />} placeholder="密码" autoComplete="current-password" />
          </Form.Item>
          <Form.Item style={{ marginBottom: 0 }}>
            <Button type="primary" htmlType="submit" loading={loading} block style={{ height: 44, borderRadius: 8, fontSize: 15, background: 'linear-gradient(135deg, #3b8cff, #2d70e0)', border: 'none' }}>登 录</Button>
          </Form.Item>
        </Form>
        <div style={{ textAlign: 'center', marginTop: 20 }}><Text type="secondary" style={{ fontSize: 12 }}>默认管理员: admin / admin123</Text></div>
      </Card>
    </div>
  );
};

export default LoginPage;
