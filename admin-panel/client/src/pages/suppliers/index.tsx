import React, { useEffect, useState, useCallback } from 'react';
import { Table, Button, Input, Select, Space, Tag, Modal, Form, message, Popconfirm, Typography, Card, Row, Col, InputNumber, Descriptions, List } from 'antd';
import { PlusOutlined, SearchOutlined, ReloadOutlined, EditOutlined, DeleteOutlined, EyeOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { useNavigate } from 'react-router-dom';
import { supplierApi } from '@/api/suppliers';
import type { Supplier, PageParams } from '@/types';

const { Title, Text } = Typography;

const statusColors: Record<string, string> = { '未合作': 'default', '意向合作': 'orange', '合作中': 'green', '已合作': 'blue', '暂停合作': 'red' };

const SuppliersPage: React.FC = () => {
  const [data, setData] = useState<Supplier[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [detail, setDetail] = useState<Supplier & { contracts?: Array<{ id: number; contract_no: string; name: string; customer_name?: string }> } | null>(null);
  const [form] = Form.useForm();
  const navigate = useNavigate();

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params: PageParams = { page, pageSize, search };
      if (statusFilter) params.cooperation_status = statusFilter;
      const res = await supplierApi.list(params);
      setData(res.data.data?.list || []);
      setTotal(res.data.data?.total || 0);
    } catch { } finally { setLoading(false); }
  }, [page, pageSize, search, statusFilter]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleAdd = () => { setEditingId(null); form.resetFields(); form.setFieldsValue({ cooperation_status: '合作中', annual_purchase_amount: 0, purchase_ratio: 0 }); setModalOpen(true); };

  const handleEdit = async (id: number) => {
    try {
      const res = await supplierApi.getById(id);
      setEditingId(id); form.setFieldsValue(res.data.data!); setModalOpen(true);
    } catch { }
  };

  const handleViewDetail = async (id: number) => {
    try {
      const res = await supplierApi.getById(id);
      setDetail(res.data.data! as Supplier & { contracts?: Array<{ id: number; contract_no: string; name: string; customer_name?: string }> });
      setDetailOpen(true);
    } catch { }
  };

  const handleDelete = async (id: number) => { await supplierApi.delete(id); message.success('供应商已删除'); fetchData(); };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      setSubmitting(true);
      editingId ? await supplierApi.update(editingId, values) : await supplierApi.create(values);
      message.success(editingId ? '供应商更新成功' : '供应商创建成功');
      setModalOpen(false); fetchData();
    } catch { } finally { setSubmitting(false); }
  };

  const formatAmount = (v: number) => {
    if (v >= 10000) return `${(v / 10000).toFixed(2)}万`;
    return v.toLocaleString('zh-CN');
  };

  const columns: ColumnsType<Supplier> = [
    { title: '序号', key: 'index', width: 60, align: 'center', render: (_: unknown, __: unknown, i: number) => (page - 1) * pageSize + i + 1 },
    { title: '供应商全称', dataIndex: 'name', ellipsis: true, render: (n: string, r: Supplier) => <a onClick={() => handleViewDetail(r.id)}>{n}</a> },
    { title: '所属行业', dataIndex: 'industry', width: 100, render: (v: string | null) => v || '-' },
    { title: '对接人', dataIndex: 'contact_name', width: 90, render: (v: string | null) => v || '-' },
    { title: '联系电话', dataIndex: 'contact_phone', width: 130, render: (v: string | null) => v || '-' },
    { title: '近一年采购额', dataIndex: 'annual_purchase_amount', width: 140, align: 'right', render: (v: number) => <span style={{ fontWeight: 600, color: v > 0 ? '#ff7d00' : '#8c8c8c' }}>{v > 0 ? `¥${formatAmount(v)}` : '-'}</span> },
    { title: '采购占比', dataIndex: 'purchase_ratio', width: 90, align: 'center', render: (v: number) => v > 0 ? <span style={{ color: '#3b8cff', fontWeight: 500 }}>{v}%</span> : '-' },
    { title: '合作状态', dataIndex: 'cooperation_status', width: 90, align: 'center', render: (v: string) => <Tag color={statusColors[v]}>{v}</Tag> },
    { title: '创建时间', dataIndex: 'created_at', width: 110, render: (v: string) => v?.substring(0, 10) },
    {
      title: '操作', key: 'actions', width: 150, fixed: 'right', render: (_: unknown, r: Supplier) => (
        <Space>
          <Button type="link" size="small" icon={<EyeOutlined />} onClick={() => handleViewDetail(r.id)}>详情</Button>
          <Button type="link" size="small" icon={<EditOutlined />} onClick={() => handleEdit(r.id)}>编辑</Button>
          <Popconfirm title="确定删除该供应商？" onConfirm={() => handleDelete(r.id)}>
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>删除</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  const totalPurchase = data.reduce((s, c) => s + c.annual_purchase_amount, 0);
  const cooperatingCount = data.filter(s => s.cooperation_status === '合作中').length;

  return (
    <div>
      <Title level={4} style={{ marginBottom: 16 }}>供应商管理</Title>
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={12} sm={6}><Card size="small"><div style={{ fontSize: 12, color: '#8c8c8c' }}>供应商总数</div><div style={{ fontSize: 20, fontWeight: 700 }}>{total}</div></Card></Col>
        <Col xs={12} sm={6}><Card size="small"><div style={{ fontSize: 12, color: '#8c8c8c' }}>合作中</div><div style={{ fontSize: 20, fontWeight: 700, color: '#00B42A' }}>{cooperatingCount}</div></Card></Col>
        <Col xs={12} sm={6}><Card size="small"><div style={{ fontSize: 12, color: '#8c8c8c' }}>近一年总采购额</div><div style={{ fontSize: 20, fontWeight: 700, color: '#ff7d00' }}>{(totalPurchase / 10000).toFixed(1)}万</div></Card></Col>
        <Col xs={12} sm={6}><Card size="small"><div style={{ fontSize: 12, color: '#8c8c8c' }}>Top1供应商占比</div><div style={{ fontSize: 20, fontWeight: 700, color: '#3b8cff' }}>{data.length > 0 ? `${data[0].purchase_ratio}%` : '-'}</div></Card></Col>
      </Row>
      <Card style={{ marginBottom: 16 }}>
        <Row gutter={[16, 12]} align="middle">
          <Col xs={24} sm={8} md={6}><Input placeholder="搜索供应商/对接人/电话/行业" prefix={<SearchOutlined />} value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} allowClear /></Col>
          <Col xs={12} sm={6} md={3}><Select placeholder="合作状态" value={statusFilter || undefined} onChange={v => { setStatusFilter(v || ''); setPage(1); }} allowClear style={{ width: '100%' }} options={['未合作', '意向合作', '合作中', '已合作', '暂停合作'].map(v => ({ value: v, label: v }))} /></Col>
          <Col xs={24} sm={4} md={12} style={{ textAlign: 'right' }}>
            <Space><Button icon={<ReloadOutlined />} onClick={fetchData}>刷新</Button><Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>新增供应商</Button></Space>
          </Col>
        </Row>
      </Card>
      <Table columns={columns} dataSource={data} rowKey="id" loading={loading}
        pagination={{ current: page, pageSize, total, showSizeChanger: true, showQuickJumper: true, showTotal: (t) => `共 ${t} 条`, onChange: (p, ps) => { setPage(p); setPageSize(ps); } }}
        scroll={{ x: 1200 }} locale={{ emptyText: '暂无供应商数据' }}
        onRow={(r) => ({ onDoubleClick: () => handleViewDetail(r.id), style: { cursor: 'pointer' } })} />

      <Modal title={editingId ? '编辑供应商' : '新增供应商'} open={modalOpen} onOk={handleSubmit} onCancel={() => setModalOpen(false)} confirmLoading={submitting} width={720} destroyOnClose>
        <Form form={form} layout="vertical" style={{ marginTop: 12 }}>
          <Row gutter={16}>
            <Col span={14}><Form.Item name="name" label="供应商全称" rules={[{ required: true, message: '请输入供应商全称' }]}><Input placeholder="与营业执照一致" /></Form.Item></Col>
            <Col span={10}><Form.Item name="industry" label="所属行业"><Input placeholder="如：信息技术、智能制造" /></Form.Item></Col>
            <Col span={8}><Form.Item name="contact_name" label="对接人姓名"><Input /></Form.Item></Col>
            <Col span={8}><Form.Item name="contact_phone" label="对接人电话"><Input /></Form.Item></Col>
            <Col span={8}><Form.Item name="contact_email" label="对接人邮箱" rules={[{ type: 'email' }]}><Input /></Form.Item></Col>
            <Col span={24}><Form.Item name="address" label="公司地址"><Input /></Form.Item></Col>
            <Col span={8}><Form.Item name="annual_purchase_amount" label="近一年采购额(元)"><InputNumber style={{ width: '100%' }} min={0} precision={2} /></Form.Item></Col>
            <Col span={8}><Form.Item name="purchase_ratio" label="采购占比(%)"><InputNumber style={{ width: '100%' }} min={0} max={100} precision={2} /></Form.Item></Col>
            <Col span={8}><Form.Item name="cooperation_status" label="合作状态"><Select options={['未合作', '意向合作', '合作中', '已合作', '暂停合作'].map(v => ({ value: v, label: v }))} /></Form.Item></Col>
            <Col span={24}><Form.Item name="notes" label="备注"><Input.TextArea rows={3} /></Form.Item></Col>
          </Row>
        </Form>
      </Modal>

      <Modal title="供应商详情" open={detailOpen} onCancel={() => setDetailOpen(false)} footer={null} width={800} destroyOnClose>
        {detail && (
          <div>
            <Descriptions column={2} bordered size="small" style={{ marginBottom: 24 }}>
              <Descriptions.Item label="供应商全称" span={2}><Text strong>{detail.name}</Text></Descriptions.Item>
              <Descriptions.Item label="所属行业">{detail.industry || '-'}</Descriptions.Item>
              <Descriptions.Item label="合作状态"><Tag color={statusColors[detail.cooperation_status]}>{detail.cooperation_status}</Tag></Descriptions.Item>
              <Descriptions.Item label="对接人">{detail.contact_name || '-'}</Descriptions.Item>
              <Descriptions.Item label="联系电话">{detail.contact_phone || '-'}</Descriptions.Item>
              <Descriptions.Item label="对接邮箱">{detail.contact_email || '-'}</Descriptions.Item>
              <Descriptions.Item label="公司地址" span={2}>{detail.address || '-'}</Descriptions.Item>
              <Descriptions.Item label="近一年采购额"><Text style={{ color: detail.annual_purchase_amount > 0 ? '#ff7d00' : '#8c8c8c', fontWeight: 600 }}>¥{detail.annual_purchase_amount.toLocaleString('zh-CN', { minimumFractionDigits: 2 })}</Text></Descriptions.Item>
              <Descriptions.Item label="采购占比"><Text style={{ color: '#3b8cff', fontWeight: 500 }}>{detail.purchase_ratio}%</Text></Descriptions.Item>
              <Descriptions.Item label="备注" span={2}>{detail.notes || '-'}</Descriptions.Item>
              <Descriptions.Item label="创建时间">{detail.created_at}</Descriptions.Item>
              <Descriptions.Item label="更新时间">{detail.updated_at}</Descriptions.Item>
            </Descriptions>
            <Title level={5}>关联合同</Title>
            {detail.contracts && detail.contracts.length > 0 ? (
              <List dataSource={detail.contracts} renderItem={(c: { id: number; contract_no: string; name: string; customer_name?: string }) => (
                <List.Item actions={[<Button type="link" key="view" onClick={() => { setDetailOpen(false); navigate(`/contracts`); }}>查看合同</Button>]}>
                  <List.Item.Meta title={<a onClick={() => { setDetailOpen(false); navigate(`/contracts`); }}>{c.contract_no} - {c.name}</a>} description={`客户: ${c.customer_name || '-'}`} />
                </List.Item>
              )} />
            ) : <Text type="secondary">暂无关联合同</Text>}
          </div>
        )}
      </Modal>
    </div>
  );
};

export default SuppliersPage;
