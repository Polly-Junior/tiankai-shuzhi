import React, { useEffect, useState, useCallback } from 'react';
import { Table, Button, Input, Select, Space, Tag, Modal, Form, message, Popconfirm, Typography, Card, Row, Col, Progress, DatePicker } from 'antd';
import { PlusOutlined, SearchOutlined, ReloadOutlined, EditOutlined, DeleteOutlined, EyeOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { projectApi } from '@/api/projects';
import { customerApi } from '@/api/customers';
import { userApi } from '@/api/users';
import type { Project, PageParams, ProjectMilestone } from '@/types';
import dayjs from 'dayjs';

const { Title, Text } = Typography;

const statusColors: Record<string, string> = { planning: 'default', in_progress: 'processing', testing: 'warning', delivered: 'cyan', completed: 'success', cancelled: 'error' };
const statusLabels: Record<string, string> = { planning: '规划中', in_progress: '进行中', testing: '测试中', delivered: '已交付', completed: '已完成', cancelled: '已取消' };
const priorityColors: Record<string, string> = { low: '#8c8c8c', medium: '#3b8cff', high: '#fa8c16', urgent: '#ff4d4f' };
const priorityLabels: Record<string, string> = { low: '低', medium: '中', high: '高', urgent: '紧急' };
const typeLabels: Record<string, string> = { ai_evaluation: 'AI评测', data_security: '数据安全', data_processing: '数据处理', bug_testing: 'BUG测试', custom: '定制开发' };

const ProjectsPage: React.FC = () => {
  const [data, setData] = useState<Project[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1); const [pageSize, setPageSize] = useState(10);
  const [search, setSearch] = useState('');
  const [sf, setSf] = useState(''); const [tf, setTf] = useState(''); const [pf, setPf] = useState('');
  const [modalOpen, setModalOpen] = useState(false); const [detailOpen, setDetailOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [customers, setCustomers] = useState<{ id: number; name: string }[]>([]);
  const [managers, setManagers] = useState<{ id: number; real_name: string }[]>([]);
  const [detail, setDetail] = useState<Project | null>(null);
  const [form] = Form.useForm();

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params: PageParams = { page, pageSize, search };
      if (sf) params.status = sf; if (tf) params.type = tf; if (pf) params.priority = pf;
      const res = await projectApi.list(params);
      setData(res.data.data?.list || []); setTotal(res.data.data?.total || 0);
    } catch { } finally { setLoading(false); }
  }, [page, pageSize, search, sf, tf, pf]);

  useEffect(() => { fetchData(); }, [fetchData]);
  useEffect(() => {
    customerApi.all().then(r => setCustomers(r.data.data || [])).catch(() => {});
    userApi.list({ page: 1, pageSize: 100 }).then(r => setManagers((r.data.data?.list || []).map(u => ({ id: u.id, real_name: u.real_name })))).catch(() => {});
  }, []);

  const handleAdd = () => { setEditingId(null); form.resetFields(); form.setFieldsValue({ status: 'planning', priority: 'medium' }); setModalOpen(true); };

  const handleEdit = async (id: number) => {
    const res = await projectApi.getById(id);
    const r = res.data.data!;
    setEditingId(id);
    form.setFieldsValue({ ...r, start_date: r.start_date ? dayjs(r.start_date) : null, end_date: r.end_date ? dayjs(r.end_date) : null });
    setModalOpen(true);
  };

  const handleDetail = async (id: number) => { const res = await projectApi.getById(id); setDetail(res.data.data!); setDetailOpen(true); };

  const handleDelete = async (id: number) => { await projectApi.delete(id); message.success('项目已删除'); fetchData(); };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      setSubmitting(true);
      const payload = { ...values, start_date: values.start_date?.format('YYYY-MM-DD'), end_date: values.end_date?.format('YYYY-MM-DD') };
      editingId ? await projectApi.update(editingId, payload) : await projectApi.create(payload);
      message.success(editingId ? '项目更新成功' : '项目创建成功');
      setModalOpen(false); fetchData();
    } catch { } finally { setSubmitting(false); }
  };

  const columns: ColumnsType<Project> = [
    { title: '项目编号', dataIndex: 'project_no', width: 130 },
    { title: '项目名称', dataIndex: 'name', ellipsis: true, render: (n: string, r: Project) => <a onClick={() => handleDetail(r.id)}>{n}</a> },
    { title: '客户', dataIndex: 'customer_name', width: 140 },
    { title: '类型', dataIndex: 'type', width: 90, render: (v: string) => <Tag>{typeLabels[v]}</Tag> },
    { title: '负责人', dataIndex: 'manager_name', width: 80, render: (v: string | null) => v || '-' },
    { title: '状态', dataIndex: 'status', width: 80, align: 'center', render: (v: string) => <Tag color={statusColors[v]}>{statusLabels[v]}</Tag> },
    { title: '优先级', dataIndex: 'priority', width: 70, align: 'center', render: (p: string) => <Tag color={priorityColors[p]}>{priorityLabels[p]}</Tag> },
    { title: '进度', dataIndex: 'progress', width: 130, render: (v: number) => <Progress percent={v} size="small" strokeColor="#3b8cff" /> },
    { title: '起止日期', key: 'date', width: 180, render: (_: unknown, r: Project) => <Text style={{ fontSize: 12 }}>{r.start_date || '-'} ~ {r.end_date || '-'}</Text> },
    { title: '操作', key: 'actions', width: 150, fixed: 'right', render: (_: unknown, r: Project) => (
        <Space>
          <Button type="link" size="small" icon={<EyeOutlined />} onClick={() => handleDetail(r.id)}>详情</Button>
          <Button type="link" size="small" icon={<EditOutlined />} onClick={() => handleEdit(r.id)}>编辑</Button>
          <Popconfirm title="确定删除？" onConfirm={() => handleDelete(r.id)}><Button type="link" size="small" danger icon={<DeleteOutlined />}>删除</Button></Popconfirm>
        </Space>
      ),
    },
  ];

  const msColumns: ColumnsType<ProjectMilestone> = [
    { title: '里程碑', dataIndex: 'name' },
    { title: '截止日期', dataIndex: 'due_date', width: 110, render: (v: string | null) => v || '-' },
    { title: '状态', dataIndex: 'status', width: 90, render: (v: string) => <Tag color={v === 'completed' ? 'green' : v === 'in_progress' ? 'blue' : 'default'}>{{ pending: '待开始', in_progress: '进行中', completed: '已完成' }[v]}</Tag> },
    { title: '完成时间', dataIndex: 'completed_at', width: 110, render: (v: string | null) => v || '-' },
  ];

  return (
    <div>
      <Title level={4} style={{ marginBottom: 16 }}>项目管理</Title>
      <Card style={{ marginBottom: 16 }}>
        <Row gutter={[16, 12]} align="middle">
          <Col xs={24} sm={8} md={6}><Input placeholder="搜索项目编号/名称/客户" prefix={<SearchOutlined />} value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} allowClear /></Col>
          <Col xs={12} sm={6} md={3}><Select placeholder="状态" value={sf || undefined} onChange={v => { setSf(v || ''); setPage(1); }} allowClear style={{ width: '100%' }} options={Object.entries(statusLabels).map(([k, v]) => ({ value: k, label: v }))} /></Col>
          <Col xs={12} sm={6} md={3}><Select placeholder="类型" value={tf || undefined} onChange={v => { setTf(v || ''); setPage(1); }} allowClear style={{ width: '100%' }} options={Object.entries(typeLabels).map(([k, v]) => ({ value: k, label: v }))} /></Col>
          <Col xs={12} sm={6} md={3}><Select placeholder="优先级" value={pf || undefined} onChange={v => { setPf(v || ''); setPage(1); }} allowClear style={{ width: '100%' }} options={Object.entries(priorityLabels).map(([k, v]) => ({ value: k, label: v }))} /></Col>
          <Col xs={24} sm={4} md={9} style={{ textAlign: 'right' }}><Space><Button icon={<ReloadOutlined />} onClick={fetchData}>刷新</Button><Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>新增项目</Button></Space></Col>
        </Row>
      </Card>
      <Table columns={columns} dataSource={data} rowKey="id" loading={loading}
        pagination={{ current: page, pageSize, total, showSizeChanger: true, showQuickJumper: true, showTotal: (t) => `共 ${t} 条`, onChange: (p, ps) => { setPage(p); setPageSize(ps); } }}
        scroll={{ x: 1200 }} locale={{ emptyText: '暂无项目数据' }} />
      <Modal title={editingId ? '编辑项目' : '新增项目'} open={modalOpen} onOk={handleSubmit} onCancel={() => setModalOpen(false)} confirmLoading={submitting} width={720} destroyOnClose>
        <Form form={form} layout="vertical" style={{ marginTop: 12 }}>
          <Row gutter={16}>
            <Col span={8}><Form.Item name="project_no" label="项目编号" rules={[{ required: true }]}><Input /></Form.Item></Col>
            <Col span={8}><Form.Item name="customer_id" label="客户" rules={[{ required: true }]}><Select showSearch optionFilterProp="label" options={customers.map(c => ({ value: c.id, label: c.name }))} /></Form.Item></Col>
            <Col span={8}><Form.Item name="type" label="项目类型" rules={[{ required: true }]}><Select options={Object.entries(typeLabels).map(([k, v]) => ({ value: k, label: v }))} /></Form.Item></Col>
            <Col span={24}><Form.Item name="name" label="项目名称" rules={[{ required: true }]}><Input /></Form.Item></Col>
            <Col span={8}><Form.Item name="manager_id" label="负责人"><Select allowClear options={managers.map(m => ({ value: m.id, label: m.real_name }))} /></Form.Item></Col>
            <Col span={8}><Form.Item name="priority" label="优先级"><Select options={Object.entries(priorityLabels).map(([k, v]) => ({ value: k, label: v }))} /></Form.Item></Col>
            <Col span={8}><Form.Item name="status" label="状态"><Select options={Object.entries(statusLabels).map(([k, v]) => ({ value: k, label: v }))} /></Form.Item></Col>
            <Col span={8}><Form.Item name="start_date" label="开始日期"><DatePicker style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={8}><Form.Item name="end_date" label="结束日期"><DatePicker style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={24}><Form.Item name="description" label="项目描述"><Input.TextArea rows={3} /></Form.Item></Col>
          </Row>
        </Form>
      </Modal>
      <Modal title="项目详情" open={detailOpen} onCancel={() => setDetailOpen(false)} footer={null} width={800}>
        {detail && (
          <div>
            <Row gutter={[16, 12]}>
              <Col span={8}><Text type="secondary">项目编号</Text><br /><Text strong>{detail.project_no}</Text></Col>
              <Col span={8}><Text type="secondary">客户</Text><br /><Text strong>{detail.customer_name}</Text></Col>
              <Col span={8}><Text type="secondary">类型</Text><br /><Tag>{typeLabels[detail.type]}</Tag></Col>
              <Col span={8}><Text type="secondary">负责人</Text><br /><Text strong>{detail.manager_name || '-'}</Text></Col>
              <Col span={8}><Text type="secondary">状态</Text><br /><Tag color={statusColors[detail.status]}>{statusLabels[detail.status]}</Tag></Col>
              <Col span={8}><Text type="secondary">优先级</Text><br /><Tag color={priorityColors[detail.priority]}>{priorityLabels[detail.priority]}</Tag></Col>
              <Col span={8}><Text type="secondary">开始日期</Text><br /><Text>{detail.start_date || '-'}</Text></Col>
              <Col span={8}><Text type="secondary">结束日期</Text><br /><Text>{detail.end_date || '-'}</Text></Col>
              <Col span={8}><Text type="secondary">进度</Text><br /><Progress percent={detail.progress} size="small" strokeColor="#3b8cff" /></Col>
              {detail.description && <Col span={24}><Text type="secondary">描述</Text><br /><Text>{detail.description}</Text></Col>}
            </Row>
            <div style={{ marginTop: 24 }}>
              <Text strong>里程碑</Text>
              <Table style={{ marginTop: 8 }} dataSource={detail.milestones || []} columns={msColumns} rowKey="id" size="small" pagination={false} locale={{ emptyText: '暂无里程碑' }} />
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default ProjectsPage;
