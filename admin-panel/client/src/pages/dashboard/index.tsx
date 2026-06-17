import React, { useEffect, useState } from 'react';
import { Row, Col, Card, Statistic, Progress, Table, Spin, Typography, Tag } from 'antd';
import { TeamOutlined, FileTextOutlined, ProjectOutlined, AppstoreOutlined, ArrowUpOutlined, RiseOutlined, ShopOutlined } from '@ant-design/icons';
import { projectApi } from '@/api/projects';
import { customerApi } from '@/api/customers';
import { supplierApi } from '@/api/suppliers';
import { contractApi } from '@/api/contracts';
import { productApi } from '@/api/products';
import type { Project } from '@/types';

const { Title, Text } = Typography;

const statusMap: Record<string, { color: string; label: string }> = {
  planning: { color: 'default', label: '规划中' }, in_progress: { color: 'processing', label: '进行中' },
  testing: { color: 'warning', label: '测试中' }, delivered: { color: 'cyan', label: '已交付' },
  completed: { color: 'success', label: '已完成' }, cancelled: { color: 'error', label: '已取消' },
};
const priorityMap: Record<string, { color: string; label: string }> = {
  low: { color: '#8c8c8c', label: '低' }, medium: { color: '#3b8cff', label: '中' },
  high: { color: '#fa8c16', label: '高' }, urgent: { color: '#ff4d4f', label: '紧急' },
};

const DashboardPage: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ customers: 0, suppliers: 0, supplierCooperating: 0, totalPurchase: 0, contracts: 0, projects: 0, products: 0, recentProjects: [] as Project[], avgProgress: 0 });

  useEffect(() => {
    (async () => {
      try {
        const [cr, sr, ctr, pr, pdr, ps] = await Promise.all([
          customerApi.list({ page: 1, pageSize: 1 }),
          supplierApi.list({ page: 1, pageSize: 100 }),
          contractApi.list({ page: 1, pageSize: 1 }),
          projectApi.list({ page: 1, pageSize: 10 }),
          productApi.list({ page: 1, pageSize: 1 }),
          projectApi.getStats(),
        ]);
        const supList = sr.data.data?.list || [];
        setStats({
          customers: cr.data.data?.total || 0,
          suppliers: sr.data.data?.total || 0,
          supplierCooperating: supList.filter(s => s.cooperation_status === '合作中').length,
          totalPurchase: supList.reduce((sum, s) => sum + s.annual_purchase_amount, 0),
          contracts: ctr.data.data?.total || 0,
          projects: pr.data.data?.total || 0, products: pdr.data.data?.total || 0,
          recentProjects: pr.data.data?.list || [], avgProgress: ps.data.data?.avgProgress || 0,
        });
      } catch { } finally { setLoading(false); }
    })();
  }, []);

  if (loading) return <div style={{ textAlign: 'center', padding: '120px 0' }}><Spin size="large" /></div>;

  const projectCols = [
    { title: '项目编号', dataIndex: 'project_no', width: 130 },
    { title: '项目名称', dataIndex: 'name', ellipsis: true },
    { title: '客户', dataIndex: 'customer_name', width: 140 },
    { title: '状态', dataIndex: 'status', width: 80, render: (s: string) => <Tag color={statusMap[s]?.color}>{statusMap[s]?.label}</Tag> },
    { title: '优先级', dataIndex: 'priority', width: 70, render: (p: string) => <Tag color={priorityMap[p]?.color}>{priorityMap[p]?.label}</Tag> },
    { title: '进度', dataIndex: 'progress', width: 140, render: (v: number) => <Progress percent={v} size="small" strokeColor="#3b8cff" /> },
  ];

  return (
    <div>
      <Title level={4} style={{ marginBottom: 24 }}>工作台</Title>
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={6}><Card hoverable><Statistic title="客户总数" value={stats.customers} prefix={<TeamOutlined style={{ color: '#3b8cff' }} />} suffix={<RiseOutlined style={{ color: '#52c41a', fontSize: 14 }} />} /></Card></Col>
        <Col xs={24} sm={12} lg={6}><Card hoverable><Statistic title="合同数量" value={stats.contracts} prefix={<FileTextOutlined style={{ color: '#7dd8ff' }} />} /></Card></Col>
        <Col xs={24} sm={12} lg={6}><Card hoverable><Statistic title="项目总数" value={stats.projects} prefix={<ProjectOutlined style={{ color: '#fa8c16' }} />} /></Card></Col>
        <Col xs={24} sm={12} lg={6}><Card hoverable><Statistic title="AI产品" value={stats.products} prefix={<AppstoreOutlined style={{ color: '#722ed1' }} />} suffix={<ArrowUpOutlined style={{ color: '#52c41a', fontSize: 14 }} />} /></Card></Col>
      </Row>
      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col xs={24} sm={8} lg={6}><Card hoverable><Statistic title="供应商总数" value={stats.suppliers} prefix={<ShopOutlined style={{ color: '#ff7d00' }} />} /></Card></Col>
        <Col xs={24} sm={8} lg={6}><Card hoverable><Statistic title="合作中供应商" value={stats.supplierCooperating} prefix={<TeamOutlined style={{ color: '#00B42A' }} />} /></Card></Col>
        <Col xs={24} sm={8} lg={6}><Card hoverable><Statistic title="近一年总采购额" value={(stats.totalPurchase / 10000).toFixed(1) + '万'} prefix={<RiseOutlined style={{ color: '#ff7d00' }} />} /></Card></Col>
        <Col xs={24} sm={8} lg={6}><Card hoverable><Statistic title="近一年总销售额" value="2,386.6万" prefix={<ArrowUpOutlined style={{ color: '#3b8cff' }} />} /></Card></Col>
      </Row>
      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col xs={24} lg={8}>
          <Card title="项目进度概览" style={{ height: 380 }}>
            <div style={{ textAlign: 'center', padding: '20px 0' }}>
              <Progress type="dashboard" percent={Math.round(stats.avgProgress)} strokeColor="#3b8cff" />
              <Text type="secondary" style={{ display: 'block', marginTop: 8 }}>平均项目进度</Text>
            </div>
          </Card>
        </Col>
        <Col xs={24} lg={16}>
          <Card title="最近项目" style={{ height: 380 }}>
            <Table dataSource={stats.recentProjects} columns={projectCols} rowKey="id" size="small" pagination={false} scroll={{ y: 260 }} locale={{ emptyText: '暂无项目数据' }} />
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default DashboardPage;
