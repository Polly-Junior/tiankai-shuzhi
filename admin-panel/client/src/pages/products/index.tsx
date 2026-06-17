import React, { useEffect, useState, useCallback } from 'react';
import { Table, Button, Input, Select, Space, Tag, Modal, Form, message, Popconfirm, Typography, Card, Row, Col, DatePicker } from 'antd';
import { PlusOutlined, SearchOutlined, ReloadOutlined, EditOutlined, DeleteOutlined, RocketOutlined, SafetyOutlined, DatabaseOutlined, BugOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { productApi } from '@/api/products';
import type { Product, PageParams } from '@/types';
import dayjs from 'dayjs';

const { Title } = Typography;

const typeIcons: Record<string, React.ReactNode> = { ai_evaluation: <RocketOutlined />, data_security: <SafetyOutlined />, data_processing: <DatabaseOutlined />, bug_testing: <BugOutlined /> };
const typeLabels: Record<string, string> = { ai_evaluation: 'AI评测', data_security: '数据安全', data_processing: '数据处理', bug_testing: 'BUG测试', other: '其他' };
const typeColors: Record<string, string> = { ai_evaluation: '#3b8cff', data_security: '#52c41a', data_processing: '#fa8c16', bug_testing: '#722ed1', other: '#8c8c8c' };
const statusColors: Record<string, string> = { development: 'processing', testing: 'warning', released: 'success', maintenance: 'default', deprecated: 'error' };
const statusLabels: Record<string, string> = { development: '开发中', testing: '测试中', released: '已发布', maintenance: '维护中', deprecated: '已停用' };

const cardSpecs = [
  { type: 'ai_evaluation', name: '天开智评', desc: 'AI模型性能自动化评测与报告生成', icon: <RocketOutlined />, color: '#3b8cff', bg: 'linear-gradient(135deg, #e6f4ff, #f0f5ff)' },
  { type: 'data_security', name: '数据安全加密', desc: '大模型数据安全信息加密软件', icon: <SafetyOutlined />, color: '#52c41a', bg: 'linear-gradient(135deg, #f6ffed, #fcffe6)' },
  { type: 'data_processing', name: '数据处理', desc: '大模型数据处理数字化软件', icon: <DatabaseOutlined />, color: '#fa8c16', bg: 'linear-gradient(135deg, #fff7e6, #fffbe6)' },
  { type: 'bug_testing', name: 'BUG测试', desc: '大模型软件开发BUG测试软件', icon: <BugOutlined />, color: '#722ed1', bg: 'linear-gradient(135deg, #f9f0ff, #f5f0ff)' },
];

const ProductsPage: React.FC = () => {
  const [data, setData] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1); const [pageSize, setPageSize] = useState(10);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState(''); const [statusFilter, setStatusFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false); const [editingId, setEditingId] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [form] = Form.useForm();

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params: PageParams = { page, pageSize, search };
      if (typeFilter) params.type = typeFilter; if (statusFilter) params.status = statusFilter;
      const res = await productApi.list(params);
      setData(res.data.data?.list || []); setTotal(res.data.data?.total || 0);
    } catch { } finally { setLoading(false); }
  }, [page, pageSize, search, typeFilter, statusFilter]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleAdd = () => { setEditingId(null); form.resetFields(); form.setFieldsValue({ status: 'development' }); setModalOpen(true); };

  const handleEdit = async (id: number) => {
    const res = await productApi.getById(id);
    const r = res.data.data!;
    setEditingId(id);
    form.setFieldsValue({ ...r, release_date: r.release_date ? dayjs(r.release_date) : null, features: typeof r.features === 'string' ? (() => { try { return JSON.parse(r.features); } catch { return [r.features]; } })() : r.features });
    setModalOpen(true);
  };

  const handleDelete = async (id: number) => { await productApi.delete(id); message.success('产品已删除'); fetchData(); };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      setSubmitting(true);
      const payload = { ...values, release_date: values.release_date?.format('YYYY-MM-DD') };
      editingId ? await productApi.update(editingId, payload) : await productApi.create(payload);
      message.success(editingId ? '产品更新成功' : '产品创建成功');
      setModalOpen(false); fetchData();
    } catch { } finally { setSubmitting(false); }
  };

  const columns: ColumnsType<Product> = [
    { title: 'ID', dataIndex: 'id', width: 50 },
    { title: '产品名称', dataIndex: 'name', width: 200, render: (n: string, r: Product) => <Space><span style={{ color: typeColors[r.type] }}>{typeIcons[r.type]}</span><a onClick={() => handleEdit(r.id)}>{n}</a></Space> },
    { title: '版本', dataIndex: 'version', width: 100, render: (v: string) => <Tag color="blue">v{v}</Tag> },
    { title: '类型', dataIndex: 'type', width: 100, render: (v: string) => <Tag color={typeColors[v]}>{typeLabels[v]}</Tag> },
    { title: '状态', dataIndex: 'status', width: 80, align: 'center', render: (v: string) => <Tag color={statusColors[v]}>{statusLabels[v]}</Tag> },
    { title: '功能特性', dataIndex: 'features', width: 280, ellipsis: true,
      render: (f: string | string[] | null) => {
        if (!f) return '-';
        let arr: string[] = [];
        if (typeof f === 'string') { try { arr = JSON.parse(f); } catch { arr = [f]; } } else if (Array.isArray(f)) arr = f;
        return <Space size={[4, 4]} wrap>{arr.slice(0, 4).map((x, i) => <Tag key={i} style={{ fontSize: 11 }}>{x}</Tag>)}{arr.length > 4 && <Tag style={{ fontSize: 11 }}>+{arr.length - 4}</Tag>}</Space>;
      },
    },
    { title: '发布日期', dataIndex: 'release_date', width: 110, render: (v: string | null) => v || '未发布' },
    { title: '操作', key: 'actions', width: 120, fixed: 'right', render: (_: unknown, r: Product) => (
        <Space>
          <Button type="link" size="small" icon={<EditOutlined />} onClick={() => handleEdit(r.id)}>编辑</Button>
          <Popconfirm title="确定删除？" onConfirm={() => handleDelete(r.id)}><Button type="link" size="small" danger icon={<DeleteOutlined />}>删除</Button></Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <Title level={4} style={{ marginBottom: 16 }}>AI产品中心</Title>
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        {cardSpecs.map(p => {
          const products = data.filter(d => d.type === p.type);
          return (
            <Col xs={24} sm={12} lg={6} key={p.type}>
              <Card hoverable style={{ background: p.bg, border: `1px solid ${p.color}20` }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                  <div style={{ width: 40, height: 40, borderRadius: 10, background: p.color, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 18 }}>{p.icon}</div>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>{p.name}</div>
                    <div style={{ fontSize: 11, color: '#8c8c8c', marginTop: 2 }}>{p.desc}</div>
                    <div style={{ marginTop: 8, fontSize: 12 }}><Tag>{products.length} 个版本</Tag></div>
                  </div>
                </div>
              </Card>
            </Col>
          );
        })}
      </Row>
      <Card style={{ marginBottom: 16 }}>
        <Row gutter={[16, 12]} align="middle">
          <Col xs={24} sm={8} md={6}><Input placeholder="搜索产品" prefix={<SearchOutlined />} value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} allowClear /></Col>
          <Col xs={12} sm={6} md={3}><Select placeholder="类型" value={typeFilter || undefined} onChange={v => { setTypeFilter(v || ''); setPage(1); }} allowClear style={{ width: '100%' }} options={Object.entries(typeLabels).map(([k, v]) => ({ value: k, label: v }))} /></Col>
          <Col xs={12} sm={6} md={3}><Select placeholder="状态" value={statusFilter || undefined} onChange={v => { setStatusFilter(v || ''); setPage(1); }} allowClear style={{ width: '100%' }} options={Object.entries(statusLabels).map(([k, v]) => ({ value: k, label: v }))} /></Col>
          <Col xs={24} sm={4} md={12} style={{ textAlign: 'right' }}><Space><Button icon={<ReloadOutlined />} onClick={fetchData}>刷新</Button><Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>新增产品</Button></Space></Col>
        </Row>
      </Card>
      <Table columns={columns} dataSource={data} rowKey="id" loading={loading}
        pagination={{ current: page, pageSize, total, showSizeChanger: true, showQuickJumper: true, showTotal: (t) => `共 ${t} 条`, onChange: (p, ps) => { setPage(p); setPageSize(ps); } }}
        scroll={{ x: 1100 }} locale={{ emptyText: '暂无产品数据' }} />
      <Modal title={editingId ? '编辑产品' : '新增产品'} open={modalOpen} onOk={handleSubmit} onCancel={() => setModalOpen(false)} confirmLoading={submitting} width={700} destroyOnClose>
        <Form form={form} layout="vertical" style={{ marginTop: 12 }}>
          <Row gutter={16}>
            <Col span={12}><Form.Item name="name" label="产品名称" rules={[{ required: true }]}><Input /></Form.Item></Col>
            <Col span={12}><Form.Item name="version" label="版本号" rules={[{ required: true }]}><Input placeholder="如 2.3.1" /></Form.Item></Col>
            <Col span={12}><Form.Item name="type" label="产品类型" rules={[{ required: true }]}><Select options={Object.entries(typeLabels).map(([k, v]) => ({ value: k, label: v }))} /></Form.Item></Col>
            <Col span={12}><Form.Item name="status" label="产品状态"><Select options={Object.entries(statusLabels).map(([k, v]) => ({ value: k, label: v }))} /></Form.Item></Col>
            <Col span={12}><Form.Item name="release_date" label="发布日期"><DatePicker style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={12}><Form.Item name="documentation_url" label="文档链接"><Input /></Form.Item></Col>
            <Col span={24}><Form.Item name="description" label="产品描述"><Input.TextArea rows={3} /></Form.Item></Col>
            <Col span={24}><Form.Item name="features" label="功能特性" help="输入后按回车添加"><Select mode="tags" placeholder="输入功能特性后按回车" style={{ width: '100%' }} /></Form.Item></Col>
          </Row>
        </Form>
      </Modal>
    </div>
  );
};

export default ProductsPage;
