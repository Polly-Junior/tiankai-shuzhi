import db, { initDatabase } from './index';
import bcrypt from 'bcryptjs';

initDatabase();
const hash = bcrypt.hashSync('admin123', 10);

if (!db.prepare('SELECT id FROM users WHERE username = ?').get('admin')) {
  db.prepare("INSERT INTO users (username, password_hash, real_name, email, phone, role, status) VALUES ('admin', ?, '系统管理员', 'admin@tiankaishuzhi.com', '13800000000', 'super_admin', 'active')").run(hash);
}

const demoUsers = [
  { username: 'zhangwei', real_name: '张伟', role: 'admin', email: 'zhangwei@tiankaishuzhi.com' },
  { username: 'liming', real_name: '李明', role: 'manager', email: 'liming@tiankaishuzhi.com' },
  { username: 'wangfang', real_name: '王芳', role: 'staff', email: 'wangfang@tiankaishuzhi.com' },
];
for (const u of demoUsers) {
  if (!db.prepare('SELECT id FROM users WHERE username = ?').get(u.username)) {
    db.prepare('INSERT INTO users (username, password_hash, real_name, email, role) VALUES (?, ?, ?, ?, ?)').run(u.username, hash, u.real_name, u.email, u.role);
  }
}

const realCustomerExists = db.prepare('SELECT id FROM customers WHERE name = ?').get('天津中数强基软件技术有限公司');

if (!realCustomerExists) {
  db.prepare('DELETE FROM customers').run();
  db.prepare('DELETE FROM contracts').run();

  const stmt = db.prepare("INSERT INTO customers (name, contact_person, phone, email, address, industry, level, source, status, notes, created_by) VALUES (?,?,?,?,?,?,?,?,?,?,?)");
  const customers = [
    ['天津中数强基软件技术有限公司', null, null, null, null, '信息技术', 'A', null, 'active', '年销售额: 12,594,339.64元, 销售占比: 52.77%', 1],
    ['建恒信安（天津）网络安全科技有限责任公司', null, null, null, null, '网络安全', 'A', null, 'active', '年销售额: 6,603,773.60元, 销售占比: 27.67%', 1],
    ['天津八叉树数字科技有限公司', null, null, null, null, '数字科技', 'B', null, 'active', '年销售额: 2,834,905.66元, 销售占比: 11.88%', 1],
    ['中国移动通信集团广东有限公司佛山分公司', null, null, null, null, '通信', 'B', null, 'active', '年销售额: 1,781,037.74元, 销售占比: 7.46%', 1],
    ['深研运筹（天津）智能科技有限公司', null, null, null, null, '智能科技', 'C', null, 'inactive', '年销售额: 0元, 销售占比: 0%, 意向合作', 1],
    ['北京禾芯企业管理有限公司', null, null, null, null, '企业管理', 'C', null, 'inactive', '年销售额: 0元, 销售占比: 0%, 意向合作', 1],
    ['天津夜明财智企业管理咨询有限公司', null, null, null, null, '企业管理咨询', 'C', null, 'inactive', '年销售额: 0元, 销售占比: 0%, 意向合作', 1],
  ];
  const insert = db.transaction(() => { for (const c of customers) stmt.run(...c); });
  insert();
  console.log('7家核心客户数据已写入');
}

const realSupplierExists = db.prepare('SELECT id FROM suppliers WHERE name = ?').get('苏州博远思启科技有限公司');

if (!realSupplierExists) {
  db.prepare('DELETE FROM suppliers').run();

  const stmt = db.prepare("INSERT INTO suppliers (name, industry, contact_name, contact_phone, contact_email, address, annual_purchase_amount, purchase_ratio, cooperation_status, created_by) VALUES (?,?,?,?,?,?,?,?,?,?)");
  const suppliers = [
    ['苏州博远思启科技有限公司', '信息技术', null, null, null, null, 9827934.53, 44.35, '合作中', 1],
    ['苏州梅瑞米斯科技有限公司', '信息技术', null, null, null, null, 4076698.11, 18.40, '合作中', 1],
    ['北京智慧纵合科技有限公司', '信息技术', null, null, null, null, 2830188.69, 12.77, '合作中', 1],
    ['苏州嘉途兴悦智能科技有限公司', '智能科技', null, null, null, null, 2827830.19, 12.76, '合作中', 1],
    ['天津星研智科科技有限公司', '智能科技', null, null, null, null, 0, 0, '合作中', 1],
    ['天津神州天海信息技术有限公司', '信息技术', null, null, null, null, 0, 0, '合作中', 1],
    ['达峰科技（天津）有限公司', '科技', null, null, null, null, 0, 0, '合作中', 1],
    ['天津融慧诚达信息科技有限公司', '信息技术', null, null, null, null, 0, 0, '合作中', 1],
    ['天津晶玺企业管理服务有限公司', '企业管理', null, null, null, null, 0, 0, '合作中', 1],
    ['天津市文煜企业管理咨询有限公司', '企业管理咨询', null, null, null, null, 0, 0, '合作中', 1],
  ];
  const insert = db.transaction(() => { for (const s of suppliers) stmt.run(...s); });
  insert();
  console.log('10家核心供应商数据已写入');
}

const seedContracts = () => {
  const contractCount = (db.prepare('SELECT COUNT(*) as count FROM contracts').get() as { count: number }).count;
  if (contractCount === 0) {
    const stmt = db.prepare("INSERT INTO contracts (contract_no, customer_id, supplier_id, name, amount, signed_date, start_date, end_date, status, payment_status, created_by) VALUES (?,?,?,?,?,?,?,?,?,?,?)");
    const contracts = [
      ['TKS-2024-001', 1, 1, 'AI模型评测平台服务合同', 5000000, '2024-01-15', '2024-01-15', '2025-01-14', 'active', 'paid', 1],
      ['TKS-2024-002', 1, 2, '数据安全加密系统采购合同', 3800000, '2024-02-20', '2024-02-20', '2025-02-19', 'active', 'partial', 1],
      ['TKS-2024-003', 2, 3, '大模型数据处理服务合同', 3500000, '2024-03-10', '2024-03-10', '2025-03-09', 'active', 'paid', 1],
      ['TKS-2024-004', 3, 4, '大模型测试工具采购合同', 1580000, '2024-04-05', '2024-04-05', '2025-04-04', 'active', 'unpaid', 1],
      ['TKS-2024-005', 2, 1, '网络安全攻防演练平台合同', 2200000, '2024-05-15', '2024-05-15', '2025-05-14', 'active', 'partial', 1],
      ['TKS-2024-006', 4, null, '移动通信AI数据处理合同', 1780000, '2024-06-01', '2024-06-01', '2025-05-31', 'active', 'paid', 1],
      ['TKS-2024-007', 1, 5, '模型评测二期扩展合同', 900000, '2024-07-10', '2024-07-10', '2025-07-09', 'pending', 'unpaid', 1],
      ['TKS-2024-008', 5, 6, '智能科技合作意向协议', 0, '2024-08-20', null, null, 'draft', 'unpaid', 1],
    ];
    const insert = db.transaction(() => { for (const c of contracts) stmt.run(...c); });
    insert();
    console.log('合同种子数据已写入');
  }
};
seedContracts();

const seedProjects = () => {
  const projectCount = (db.prepare('SELECT COUNT(*) as count FROM projects').get() as { count: number }).count;
  if (projectCount === 0) {
    const stmt = db.prepare("INSERT INTO projects (project_no, contract_id, customer_id, name, type, manager_id, status, priority, progress, start_date, end_date, description, created_by) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)");
    const projects = [
      ['PRJ-2024-001', 1, 1, '天津中数强基AI模型评测平台', 'ai_evaluation', 2, 'in_progress', 'high', 65, '2024-01-20', '2024-08-30', '为天津中数强基搭建AI模型性能自动化评测平台', 1],
      ['PRJ-2024-002', 2, 1, '中数强基数据安全加密项目', 'data_security', 3, 'in_progress', 'high', 40, '2024-03-01', '2024-12-31', '部署大模型数据安全信息加密系统', 1],
      ['PRJ-2024-003', 3, 2, '建恒信安网络安全数据处理平台', 'data_processing', 2, 'in_progress', 'urgent', 75, '2024-03-15', '2024-09-30', '构建大模型数据处理数字化平台', 1],
      ['PRJ-2024-004', 4, 3, '八叉树大模型测试平台', 'bug_testing', 3, 'in_progress', 'medium', 50, '2024-04-10', '2025-02-28', '部署大模型软件BUG测试平台', 1],
      ['PRJ-2024-005', 5, 2, '建恒信安攻防演练平台', 'custom', 2, 'in_progress', 'urgent', 30, '2024-05-20', '2025-04-30', '构建网络安全攻防演练平台', 1],
      ['PRJ-2024-006', 6, 4, '广东移动AI数据处理项目', 'data_processing', 4, 'planning', 'high', 10, '2024-06-15', '2025-05-31', '移动通信AI数据处理系统', 1],
      ['PRJ-2024-007', null, 5, '深研运筹智能体研究平台', 'custom', 2, 'planning', 'medium', 5, '2024-07-01', '2025-06-30', '联合构建大模型智能体评测平台', 1],
      ['PRJ-2024-008', null, 3, '八叉树数字化升级项目', 'data_processing', 4, 'completed', 'medium', 100, '2024-01-10', '2024-06-15', '企业数据清洗标注增强一站式平台', 1],
      ['PRJ-2024-009', null, 4, '广东移动智能客服测试', 'bug_testing', 2, 'in_progress', 'high', 55, '2024-04-01', '2025-01-31', '智能客服大模型鲁棒性测试平台', 1],
    ];
    const insert = db.transaction(() => { for (const p of projects) stmt.run(...p); });
    insert();
    console.log('项目种子数据已写入');
  }
};
seedProjects();

const seedProducts = () => {
  const productCount = (db.prepare('SELECT COUNT(*) as count FROM products').get() as { count: number }).count;
  if (productCount === 0) {
    const stmt = db.prepare("INSERT INTO products (name, version, type, description, features, status, release_date, created_by) VALUES (?,?,?,?,?,?,?,?)");
    const products = [
      ['天开智评', 'v2.3.1', 'ai_evaluation', 'AI模型性能自动化评测与报告生成软件。支持CV、NLP、语音、多模态等主流AI模型的自动化评测。', JSON.stringify(['自动化评测流水线', '多维度性能指标', '可视化报告生成', '批量模型对比', '回归测试支持', 'GPU资源监控', '评测数据管理']), 'released', '2024-01-10', 1],
      ['大模型数据安全信息加密软件', 'v1.8.0', 'data_security', '面向大模型训练和推理场景的数据安全加密解决方案，支持联邦学习、差分隐私等前沿技术。', JSON.stringify(['端到端数据加密', '联邦学习支持', '差分隐私保护', '安全审计日志', '密钥生命周期管理', '合规性检查']), 'released', '2024-02-15', 1],
      ['大模型数据处理数字化软件', 'v3.0.2', 'data_processing', '一站式大模型数据处理平台，覆盖数据采集、清洗、标注、增强、质量评估全流程。', JSON.stringify(['智能数据清洗', '自动标注引擎', '数据增强工具', '质量评估系统', '分布式处理', '多格式兼容', '版本管理']), 'released', '2024-03-20', 1],
      ['大模型软件开发BUG测试软件', 'v1.5.3', 'bug_testing', '专注于大模型软件质量保障的自动化测试平台，支持功能/性能/安全/鲁棒性测试。', JSON.stringify(['自动化测试用例生成', '大模型鲁棒性测试', '性能压测', '安全漏洞扫描', '回归测试', 'CI/CD集成', '测试报告']), 'testing', '2024-05-01', 1],
      ['天开智评 - 企业版', 'v3.0.0-beta', 'ai_evaluation', '天开智评企业版，支持多租户架构、私有化部署、与企业CI/CD系统深度集成。', JSON.stringify(['多租户隔离', '私有化部署', 'CI/CD集成', '自定义评测指标', '团队协作', 'API接口']), 'development', null, 1],
    ];
    const insert = db.transaction(() => { for (const p of products) stmt.run(...p); });
    insert();
    console.log('产品种子数据已写入');
  }
};
seedProducts();

console.log('Seed completed: 真实业务数据初始化完成.');
process.exit(0);
