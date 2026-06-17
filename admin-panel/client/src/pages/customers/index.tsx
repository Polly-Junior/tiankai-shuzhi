import React, { useEffect, useState, useCallback } from 'react';
import { Table, Button, Input, Select, Space, Tag, Modal, Form, message, Popconfirm, Typography, Card, Row, Col } from 'antd';
import { PlusOutlined, SearchOutlined, ReloadOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { customerApi } from '@/api/customers';
import type { Customer, PageParams } from '@/types';

const { Title } = Typography;
const levelColors: Record<string, string> = { A: 'red', B: 'blue', C: 'default', D: 'default' };
const statusColors: Record<string, string> = { active: 'green', inactive: 'orange', blacklist: 'red' };
const statusLabels: Record<string, string> = { active: '活跃', inactive: '非活跃', blacklist: '黑名单' };

const CustomersPage: React.FC = () => {
  const [data, setData] = useState<Customer[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [search, setSearch] = useState('');
  const [levelFilter, setLevelFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [form] = Form.useForm();

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params: PageParams = { page, pageSize, search };
      if (levelFilter) params.level = levelFilter;
      if (statusFilter) params.status = statusFilter;
      const res = await customerApi.list(params);
      setData(res.data.data?.list || []);
      setTotal(res.data.data?.total || 0);
    } catch { } finally { setLoading(false); }
  }, [page, pageSize, search, levelFilter, statusFilter]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleAdd = () => { setEditingId(null); form.resetFields(); form.setFieldsValue({ level: 'C', status: 'active' }); setModalOpen(true); };

  const handleEdit = async (id: number) => {
    const res = await customerApi.getById(id);
    setEditingId(id); form.setFieldsValue(res.data.data); setModalOpen(true);
  };

  const handleDelete = async (id: number) => { await customerApi.delete(id); message.success('客户已删除'); fetchData(); };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      setSubmitting(true);
      editingId ? await customerApi.update(editingId, values) : await customerApi.create(values);
      message.success(editingId ? '客户更新成功' : '客户创建成功');
      setModalOpen(false); fetchData();
    } catch { } finally { setSubmitting(false); }
  };

  const columns: ColumnsType<Customer> = [
    { title: 'ID', dataIndex: 'id', width: 50 },
    { title: '客户名称', dataIndex: 'name', ellipsis: true, render: (n: string, r: Customer) => <a onClick={() => handleEdit(r.id)}>{n}</a> },
    { title: '联系人', dataIndex: 'contact_person', width: 100, render: (v: string | null) => v || '-' },
    { title: '电话', dataIndex: 'phone', width: 130, render: (v: string | null) => v || '-' },
    { title: '行业', dataIndex: 'industry', width: 100, render: (v: string | null) => v || '-' },
    { title: '等级', dataIndex: 'level', width: 60, align: 'center', render: (v: string) => <Tag color={levelColors[v]}>{v}级</Tag> },
    { title: '状态', dataIndex: 'status', width: 80, align: 'center', render: (v: string) => <Tag color={statusColors[v]}>{statusLabels[v]}</Tag> },
    { title: '来源', dataIndex: 'source', width: 90, render: (v: string | null) => v || '-' },
    { title: '创建时间', dataIndex: 'created_at', width: 110, render: (v: string) => v?.substring(0, 10) },
    { title: '操作', key: 'actions', width: 120, fixed: 'right', render: (_: unknown, r: Customer) => (
        <Space>
          <Button type="link" size="small" icon={<EditOutlined />} onClick={() => handleEdit(r.id)}>编辑</Button>
          <Popconfirm title="确定删除该客户？" onConfirm={() => handleDelete(r.id)}>
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>删除</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <Title level={4} style={{ marginBottom: 16 }}>客户管理</Title>
      <Card style={{ marginBottom: 16 }}>
        <Row gutter={[16, 12]} align="middle">
          <Col xs={24} sm={8} md={6}><Input placeholder="搜索客户名称/联系人/电话" prefix={<SearchOutlined />} value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} allowClear /></Col>
          <Col xs={12} sm={6} md={3}><Select placeholder="等级筛选" value={levelFilter || undefined} onChange={v => { setLevelFilter(v || ''); setPage(1); }} allowClear style={{ width: '100%' }} options={['A','B','C','D'].map(v => ({ value: v, label: `${v}级` }))} /></Col>
          <Col xs={12} sm={6} md={3}><Select placeholder="状态筛选" value={statusFilter || undefined} onChange={v => { setStatusFilter(v || ''); setPage(1); }} allowClear style={{ width: '100%' }} options={Object.entries(statusLabels).map(([k, v]) => ({ value: k, label: v }))} /></Col>
          <Col xs={24} sm={4} md={12} style={{ textAlign: 'right' }}>
            <Space><Button icon={<ReloadOutlined />} onClick={fetchData}>刷新</Button><Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>新增客户</Button></Space>
          </Col>
        </Row>
      </Card>
      <Table columns={columns} dataSource={data} rowKey="id" loading={loading}
        pagination={{ current: page, pageSize, total, showSizeChanger: true, showQuickJumper: true, showTotal: (t) => `共 ${t} 条`, onChange: (p, ps) => { setPage(p); setPageSize(ps); } }}
        scroll={{ x: 1100 }} locale={{ emptyText: '暂无客户数据' }} />
      <Modal title={editingId ? '编辑客户' : '新增客户'} open={modalOpen} onOk={handleSubmit} onCancel={() => setModalOpen(false)} confirmLoading={submitting} width={640} destroyOnClose>
        <Form form={form} layout="vertical" style={{ marginTop: 12 }}>
          <Row gutter={16}>
            <Col span={12}><Form.Item name="name" label="客户名称" rules={[{ required: true, message: '请输入客户名称' }]}><Input /></Form.Item></Col>
            <Col span={12}><Form.Item name="contact_person" label="联系人"><Input /></Form.Item></Col>
            <Col span={12}><Form.Item name="phone" label="联系电话"><Input /></Form.Item></Col>
            <Col span={12}><Form.Item name="email" label="邮箱" rules={[{ type: 'email' }]}><Input /></Form.Item></Col>
            <Col span={12}><Form.Item name="industry" label="行业"><Input placeholder="如：互联网、金融" /></Form.Item></Col>
            <Col span={12}><Form.Item name="address" label="地址"><Input /></Form.Item></Col>
            <Col span={8}><Form.Item name="level" label="客户等级"><Select options={['A','B','C','D'].map(v => ({ value: v, label: `${v}级` }))} /></Form.Item></Col>
            <Col span={8}><Form.Item name="source" label="来源渠道"><Select options={['渠道推荐','自主开发','展会获取','招标项目','学术合作'].map(v => ({ value: v, label: v }))} /></Form.Item></Col>
            <Col span={8}><Form.Item name="status" label="状态"><Select options={Object.entries(statusLabels).map(([k, v]) => ({ value: k, label: v }))} /></Form.Item></Col>
            <Col span={24}><Form.Item name="notes" label="备注"><Input.TextArea rows={3} /></Form.Item></Col>
          </Row>
        </Form>
      </Modal>
    </div>
  );
};

export default CustomersPage;
