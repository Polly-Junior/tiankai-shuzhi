import React, { useEffect, useState, useCallback } from 'react';
import { Table, Button, Input, Select, Space, Tag, Modal, Form, message, Popconfirm, Typography, Card, Row, Col, InputNumber, DatePicker } from 'antd';
import { PlusOutlined, SearchOutlined, ReloadOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { contractApi } from '@/api/contracts';
import { customerApi } from '@/api/customers';
import { supplierApi } from '@/api/suppliers';
import type { Contract, PageParams } from '@/types';
import dayjs from 'dayjs';

const { Title } = Typography;

const statusColors: Record<string, string> = { draft: 'default', pending: 'orange', active: 'green', completed: 'blue', terminated: 'red' };
const statusLabels: Record<string, string> = { draft: '草稿', pending: '待审批', active: '执行中', completed: '已完成', terminated: '已终止' };
const payColors: Record<string, string> = { unpaid: 'red', partial: 'orange', paid: 'green' };
const payLabels: Record<string, string> = { unpaid: '未付', partial: '部分', paid: '已付' };

const ContractsPage: React.FC = () => {
  const [data, setData] = useState<Contract[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1); const [pageSize, setPageSize] = useState(10);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState(''); const [payFilter, setPayFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false); const [editingId, setEditingId] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [customers, setCustomers] = useState<{ id: number; name: string }[]>([]);
  const [suppliers, setSuppliers] = useState<{ id: number; name: string }[]>([]);
  const [form] = Form.useForm();

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params: PageParams = { page, pageSize, search };
      if (statusFilter) params.status = statusFilter;
      if (payFilter) params.payment_status = payFilter;
      const res = await contractApi.list(params);
      setData(res.data.data?.list || []); setTotal(res.data.data?.total || 0);
    } catch { } finally { setLoading(false); }
  }, [page, pageSize, search, statusFilter, payFilter]);

  useEffect(() => { fetchData(); }, [fetchData]);
  useEffect(() => { customerApi.all().then(r => setCustomers(r.data.data || [])).catch(() => {}); supplierApi.options().then(r => setSuppliers(r.data.data || [])).catch(() => {}); }, []);

  const handleAdd = () => { setEditingId(null); form.resetFields(); form.setFieldsValue({ status: 'draft', payment_status: 'unpaid' }); setModalOpen(true); };

  const handleEdit = async (id: number) => {
    const res = await contractApi.getById(id);
    const r = res.data.data!;
    setEditingId(id);
    form.setFieldsValue({ ...r, signed_date: r.signed_date ? dayjs(r.signed_date) : null, start_date: r.start_date ? dayjs(r.start_date) : null, end_date: r.end_date ? dayjs(r.end_date) : null });
    setModalOpen(true);
  };

  const handleDelete = async (id: number) => { await contractApi.delete(id); message.success('合同已删除'); fetchData(); };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      setSubmitting(true);
      const payload = { ...values, signed_date: values.signed_date?.format('YYYY-MM-DD'), start_date: values.start_date?.format('YYYY-MM-DD'), end_date: values.end_date?.format('YYYY-MM-DD') };
      editingId ? await contractApi.update(editingId, payload) : await contractApi.create(payload);
      message.success(editingId ? '合同更新成功' : '合同创建成功');
      setModalOpen(false); fetchData();
    } catch { } finally { setSubmitting(false); }
  };

  const columns: ColumnsType<Contract> = [
    { title: '合同编号', dataIndex: 'contract_no', width: 130 },
    { title: '合同名称', dataIndex: 'name', ellipsis: true },
    { title: '客户', dataIndex: 'customer_name', width: 140 },
    { title: '供应商', dataIndex: 'supplier_name', width: 140, render: (v: string | null) => v || '-' },
    { title: '金额(元)', dataIndex: 'amount', width: 130, align: 'right', render: (v: number) => <span style={{ fontWeight: 600 }}>{v.toLocaleString('zh-CN')}</span> },
    { title: '状态', dataIndex: 'status', width: 80, align: 'center', render: (v: string) => <Tag color={statusColors[v]}>{statusLabels[v]}</Tag> },
    { title: '回款', dataIndex: 'payment_status', width: 70, align: 'center', render: (v: string) => <Tag color={payColors[v]}>{payLabels[v]}</Tag> },
    { title: '签约日期', dataIndex: 'signed_date', width: 100, render: (v: string | null) => v || '-' },
    { title: '合同期限', key: 'period', width: 160, render: (_: unknown, r: Contract) => r.start_date ? `${r.start_date} ~ ${r.end_date || '?'}` : '-' },
    { title: '操作', key: 'actions', width: 120, fixed: 'right', render: (_: unknown, r: Contract) => (
        <Space>
          <Button type="link" size="small" icon={<EditOutlined />} onClick={() => handleEdit(r.id)}>编辑</Button>
          <Popconfirm title="确定删除该合同？" onConfirm={() => handleDelete(r.id)}><Button type="link" size="small" danger icon={<DeleteOutlined />}>删除</Button></Popconfirm>
        </Space>
      ),
    },
  ];

  const totalAmount = data.reduce((s, c) => s + c.amount, 0);

  return (
    <div>
      <Title level={4} style={{ marginBottom: 16 }}>合同管理</Title>
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={12} sm={6}><Card size="small"><div style={{ fontSize: 12, color: '#8c8c8c' }}>合同总数</div><div style={{ fontSize: 20, fontWeight: 700 }}>{total}</div></Card></Col>
        <Col xs={12} sm={6}><Card size="small"><div style={{ fontSize: 12, color: '#8c8c8c' }}>合同总金额</div><div style={{ fontSize: 20, fontWeight: 700 }}>{(totalAmount / 10000).toFixed(1)}万</div></Card></Col>
        <Col xs={12} sm={6}><Card size="small"><div style={{ fontSize: 12, color: '#8c8c8c' }}>执行中</div><div style={{ fontSize: 20, fontWeight: 700 }}>{data.filter(c => c.status === 'active').length}</div></Card></Col>
        <Col xs={12} sm={6}><Card size="small"><div style={{ fontSize: 12, color: '#8c8c8c' }}>已付清</div><div style={{ fontSize: 20, fontWeight: 700 }}>{data.filter(c => c.payment_status === 'paid').length}</div></Card></Col>
      </Row>
      <Card style={{ marginBottom: 16 }}>
        <Row gutter={[16, 12]} align="middle">
          <Col xs={24} sm={8} md={6}><Input placeholder="搜索合同编号/名称/客户" prefix={<SearchOutlined />} value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} allowClear /></Col>
          <Col xs={12} sm={6} md={3}><Select placeholder="状态" value={statusFilter || undefined} onChange={v => { setStatusFilter(v || ''); setPage(1); }} allowClear style={{ width: '100%' }} options={Object.entries(statusLabels).map(([k, v]) => ({ value: k, label: v }))} /></Col>
          <Col xs={12} sm={6} md={3}><Select placeholder="回款" value={payFilter || undefined} onChange={v => { setPayFilter(v || ''); setPage(1); }} allowClear style={{ width: '100%' }} options={Object.entries(payLabels).map(([k, v]) => ({ value: k, label: v }))} /></Col>
          <Col xs={24} sm={4} md={12} style={{ textAlign: 'right' }}><Space><Button icon={<ReloadOutlined />} onClick={fetchData}>刷新</Button><Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>新增合同</Button></Space></Col>
        </Row>
      </Card>
      <Table columns={columns} dataSource={data} rowKey="id" loading={loading}
        pagination={{ current: page, pageSize, total, showSizeChanger: true, showQuickJumper: true, showTotal: (t) => `共 ${t} 条`, onChange: (p, ps) => { setPage(p); setPageSize(ps); } }}
        scroll={{ x: 1100 }} locale={{ emptyText: '暂无合同数据' }} />
      <Modal title={editingId ? '编辑合同' : '新增合同'} open={modalOpen} onOk={handleSubmit} onCancel={() => setModalOpen(false)} confirmLoading={submitting} width={720} destroyOnClose>
        <Form form={form} layout="vertical" style={{ marginTop: 12 }}>
          <Row gutter={16}>
            <Col span={8}><Form.Item name="contract_no" label="合同编号" rules={[{ required: true }]}><Input /></Form.Item></Col>
            <Col span={8}><Form.Item name="customer_id" label="客户" rules={[{ required: true }]}><Select showSearch optionFilterProp="label" options={customers.map(c => ({ value: c.id, label: c.name }))} /></Form.Item></Col>
            <Col span={8}><Form.Item name="supplier_id" label="供应商"><Select showSearch optionFilterProp="label" allowClear placeholder="选择供应商" options={suppliers.map(s => ({ value: s.id, label: s.name }))} /></Form.Item></Col>
            <Col span={8}><Form.Item name="amount" label="合同金额(元)" rules={[{ required: true }]}><InputNumber style={{ width: '100%' }} min={0} precision={2} /></Form.Item></Col>
            <Col span={24}><Form.Item name="name" label="合同名称" rules={[{ required: true }]}><Input /></Form.Item></Col>
            <Col span={8}><Form.Item name="signed_date" label="签约日期"><DatePicker style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={8}><Form.Item name="start_date" label="开始日期"><DatePicker style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={8}><Form.Item name="end_date" label="结束日期"><DatePicker style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={8}><Form.Item name="status" label="状态"><Select options={Object.entries(statusLabels).map(([k, v]) => ({ value: k, label: v }))} /></Form.Item></Col>
            <Col span={8}><Form.Item name="payment_status" label="回款状态"><Select options={Object.entries(payLabels).map(([k, v]) => ({ value: k, label: v }))} /></Form.Item></Col>
            <Col span={24}><Form.Item name="notes" label="备注"><Input.TextArea rows={3} /></Form.Item></Col>
          </Row>
        </Form>
      </Modal>
    </div>
  );
};

export default ContractsPage;
