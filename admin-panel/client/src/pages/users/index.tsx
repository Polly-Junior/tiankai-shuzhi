import React, { useEffect, useState, useCallback } from 'react';
import { Table, Button, Input, Select, Space, Tag, Modal, Form, message, Popconfirm, Typography, Card, Row, Col } from 'antd';
import { PlusOutlined, SearchOutlined, ReloadOutlined, EditOutlined, DeleteOutlined, LockOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { userApi } from '@/api/users';
import { useAuth } from '@/contexts/AuthContext';
import type { User, PageParams } from '@/types';

const { Title } = Typography;
const roleLabels: Record<string, string> = { super_admin: '超级管理员', admin: '管理员', manager: '项目经理', staff: '员工' };
const roleColors: Record<string, string> = { super_admin: 'red', admin: 'blue', manager: 'orange', staff: 'default' };

const UsersPage: React.FC = () => {
  const { hasRole } = useAuth();
  const [data, setData] = useState<User[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1); const [pageSize, setPageSize] = useState(10);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState(''); const [statusFilter, setStatusFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false); const [editingId, setEditingId] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [form] = Form.useForm();
  const isSuperAdmin = hasRole('super_admin');

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params: PageParams = { page, pageSize, search };
      if (roleFilter) params.role = roleFilter; if (statusFilter) params.status = statusFilter;
      const res = await userApi.list(params);
      setData(res.data.data?.list || []); setTotal(res.data.data?.total || 0);
    } catch { } finally { setLoading(false); }
  }, [page, pageSize, search, roleFilter, statusFilter]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleAdd = () => { setEditingId(null); form.resetFields(); form.setFieldsValue({ role: 'staff' }); setModalOpen(true); };

  const handleEdit = async (id: number) => { const res = await userApi.getById(id); setEditingId(id); form.setFieldsValue(res.data.data); setModalOpen(true); };

  const handleDelete = async (id: number) => { await userApi.delete(id); message.success('用户已删除'); fetchData(); };

  const handleResetPwd = async (id: number) => { await userApi.resetPassword(id); message.success('密码已重置为 123456'); };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      setSubmitting(true);
      editingId ? await userApi.update(editingId, values) : await userApi.create(values);
      message.success(editingId ? '用户更新成功' : '用户创建成功');
      setModalOpen(false); fetchData();
    } catch { } finally { setSubmitting(false); }
  };

  const columns: ColumnsType<User> = [
    { title: 'ID', dataIndex: 'id', width: 50 },
    { title: '用户名', dataIndex: 'username', width: 120 },
    { title: '姓名', dataIndex: 'real_name', width: 100 },
    { title: '邮箱', dataIndex: 'email', width: 180, ellipsis: true, render: (v: string | null) => v || '-' },
    { title: '电话', dataIndex: 'phone', width: 130, render: (v: string | null) => v || '-' },
    { title: '角色', dataIndex: 'role', width: 110, render: (v: string) => <Tag color={roleColors[v]}>{roleLabels[v]}</Tag> },
    { title: '状态', dataIndex: 'status', width: 70, align: 'center', render: (v: string) => <Tag color={v === 'active' ? 'green' : 'red'}>{v === 'active' ? '正常' : '禁用'}</Tag> },
    { title: '最后登录', dataIndex: 'last_login_at', width: 110, render: (v: string | null) => v || '从未登录' },
    { title: '创建时间', dataIndex: 'created_at', width: 110, render: (v: string) => v?.substring(0, 10) },
    { title: '操作', key: 'actions', width: 180, fixed: 'right', render: (_: unknown, r: User) => (
        <Space>
          <Button type="link" size="small" icon={<EditOutlined />} onClick={() => handleEdit(r.id)}>编辑</Button>
          <Button type="link" size="small" icon={<LockOutlined />} onClick={() => handleResetPwd(r.id)}>重置密码</Button>
          {isSuperAdmin && <Popconfirm title="确定删除？" onConfirm={() => handleDelete(r.id)}><Button type="link" size="small" danger icon={<DeleteOutlined />}>删除</Button></Popconfirm>}
        </Space>
      ),
    },
  ];

  return (
    <div>
      <Title level={4} style={{ marginBottom: 16 }}>用户管理</Title>
      <Card style={{ marginBottom: 16 }}>
        <Row gutter={[16, 12]} align="middle">
          <Col xs={24} sm={8} md={6}><Input placeholder="搜索用户名/姓名/邮箱" prefix={<SearchOutlined />} value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} allowClear /></Col>
          <Col xs={12} sm={6} md={3}><Select placeholder="角色" value={roleFilter || undefined} onChange={v => { setRoleFilter(v || ''); setPage(1); }} allowClear style={{ width: '100%' }} options={Object.entries(roleLabels).map(([k, v]) => ({ value: k, label: v }))} /></Col>
          <Col xs={12} sm={6} md={3}><Select placeholder="状态" value={statusFilter || undefined} onChange={v => { setStatusFilter(v || ''); setPage(1); }} allowClear style={{ width: '100%' }} options={[{ value: 'active', label: '正常' }, { value: 'disabled', label: '禁用' }]} /></Col>
          <Col xs={24} sm={4} md={12} style={{ textAlign: 'right' }}><Space><Button icon={<ReloadOutlined />} onClick={fetchData}>刷新</Button><Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>新增用户</Button></Space></Col>
        </Row>
      </Card>
      <Table columns={columns} dataSource={data} rowKey="id" loading={loading}
        pagination={{ current: page, pageSize, total, showSizeChanger: true, showQuickJumper: true, showTotal: (t) => `共 ${t} 条`, onChange: (p, ps) => { setPage(p); setPageSize(ps); } }}
        scroll={{ x: 1200 }} locale={{ emptyText: '暂无用户数据' }} />
      <Modal title={editingId ? '编辑用户' : '新增用户'} open={modalOpen} onOk={handleSubmit} onCancel={() => setModalOpen(false)} confirmLoading={submitting} width={560} destroyOnClose>
        <Form form={form} layout="vertical" style={{ marginTop: 12 }}>
          <Row gutter={16}>
            <Col span={12}><Form.Item name="username" label="用户名" rules={[{ required: true }]}><Input disabled={!!editingId} /></Form.Item></Col>
            <Col span={12}><Form.Item name="real_name" label="姓名" rules={[{ required: true }]}><Input /></Form.Item></Col>
            {!editingId && <Col span={12}><Form.Item name="password" label="密码" rules={[{ required: true, min: 6 }]}><Input.Password /></Form.Item></Col>}
            <Col span={12}><Form.Item name="email" label="邮箱" rules={[{ type: 'email' }]}><Input /></Form.Item></Col>
            <Col span={12}><Form.Item name="phone" label="电话"><Input /></Form.Item></Col>
            <Col span={12}><Form.Item name="role" label="角色"><Select options={Object.entries(roleLabels).map(([k, v]) => ({ value: k, label: v }))} /></Form.Item></Col>
            {editingId && <Col span={12}><Form.Item name="status" label="状态"><Select options={[{ value: 'active', label: '正常' }, { value: 'disabled', label: '禁用' }]} /></Form.Item></Col>}
          </Row>
        </Form>
      </Modal>
    </div>
  );
};

export default UsersPage;
