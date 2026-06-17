export interface User {
  id: number;
  username: string;
  password_hash: string;
  real_name: string;
  email: string | null;
  phone: string | null;
  avatar_url: string | null;
  role: 'super_admin' | 'admin' | 'manager' | 'staff';
  status: 'active' | 'disabled';
  last_login_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Customer {
  id: number;
  name: string;
  contact_person: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  industry: string | null;
  level: 'A' | 'B' | 'C' | 'D';
  source: string | null;
  status: 'active' | 'inactive' | 'blacklist';
  notes: string | null;
  created_by: number | null;
  created_at: string;
  updated_at: string;
}

export interface Supplier {
  id: number;
  name: string;
  industry: string | null;
  contact_name: string | null;
  contact_phone: string | null;
  contact_email: string | null;
  address: string | null;
  annual_purchase_amount: number;
  purchase_ratio: number;
  cooperation_status: '未合作' | '意向合作' | '合作中' | '已合作' | '暂停合作';
  notes: string | null;
  created_by: number | null;
  created_at: string;
  updated_at: string;
}

export interface Contract {
  id: number;
  contract_no: string;
  customer_id: number;
  name: string;
  amount: number;
  signed_date: string | null;
  start_date: string | null;
  end_date: string | null;
  status: 'draft' | 'pending' | 'active' | 'completed' | 'terminated';
  payment_status: 'unpaid' | 'partial' | 'paid';
  attachment_url: string | null;
  notes: string | null;
  created_by: number | null;
  created_at: string;
  updated_at: string;
}

export interface Project {
  id: number;
  project_no: string;
  contract_id: number | null;
  customer_id: number;
  name: string;
  type: 'ai_evaluation' | 'data_security' | 'data_processing' | 'bug_testing' | 'custom';
  manager_id: number | null;
  status: 'planning' | 'in_progress' | 'testing' | 'delivered' | 'completed' | 'cancelled';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  progress: number;
  start_date: string | null;
  end_date: string | null;
  description: string | null;
  created_by: number | null;
  created_at: string;
  updated_at: string;
}

export interface ProjectMilestone {
  id: number;
  project_id: number;
  name: string;
  description: string | null;
  due_date: string | null;
  completed_at: string | null;
  status: 'pending' | 'in_progress' | 'completed';
  sort_order: number;
  created_at: string;
}

export interface Product {
  id: number;
  name: string;
  version: string;
  type: 'ai_evaluation' | 'data_security' | 'data_processing' | 'bug_testing' | 'other';
  description: string | null;
  features: string | null;
  status: 'development' | 'testing' | 'released' | 'maintenance' | 'deprecated';
  release_date: string | null;
  documentation_url: string | null;
  created_by: number | null;
  created_at: string;
  updated_at: string;
}

export interface OperationLog {
  id: number;
  user_id: number | null;
  action: string;
  module: string;
  detail: string | null;
  ip_address: string | null;
  created_at: string;
}

export interface LoginRequest { username: string; password: string; }

export interface PaginationQuery {
  page?: number; pageSize?: number;
  sortField?: string; sortOrder?: 'ascend' | 'descend';
  search?: string; [key: string]: unknown;
}

export interface PaginatedResponse<T> {
  list: T[]; total: number; page: number; pageSize: number;
}

export interface JwtPayload { userId: number; username: string; role: string; }

declare global { namespace Express { interface Request { user?: JwtPayload; } } }
