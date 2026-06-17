export interface User {
  id: number; username: string; real_name: string; email: string | null; phone: string | null;
  avatar_url: string | null; role: 'super_admin' | 'admin' | 'manager' | 'staff';
  status: 'active' | 'disabled'; last_login_at: string | null; created_at: string; updated_at: string;
}

export interface LoginRequest { username: string; password: string; }
export interface LoginResult { token: string; user: User; }

export interface Customer {
  id: number; name: string; contact_person: string | null; phone: string | null; email: string | null;
  address: string | null; industry: string | null; level: 'A' | 'B' | 'C' | 'D'; source: string | null;
  status: 'active' | 'inactive' | 'blacklist'; notes: string | null;
  created_by: number | null; creator_name?: string; created_at: string; updated_at: string;
}

export interface Supplier {
  id: number; name: string; industry: string | null;
  contact_name: string | null; contact_phone: string | null; contact_email: string | null;
  address: string | null;
  annual_purchase_amount: number; purchase_ratio: number;
  cooperation_status: '未合作' | '意向合作' | '合作中' | '已合作' | '暂停合作';
  notes: string | null;
  created_by: number | null; creator_name?: string; created_at: string; updated_at: string;
}

export interface Contract {
  id: number; contract_no: string; customer_id: number; customer_name?: string;
  supplier_id: number | null; supplier_name?: string;
  name: string;
  amount: number; signed_date: string | null; start_date: string | null; end_date: string | null;
  status: 'draft' | 'pending' | 'active' | 'completed' | 'terminated';
  payment_status: 'unpaid' | 'partial' | 'paid'; attachment_url: string | null; notes: string | null;
  created_by: number | null; creator_name?: string; created_at: string; updated_at: string;
}

export interface Project {
  id: number; project_no: string; contract_id: number | null; contract_no?: string;
  customer_id: number; customer_name?: string; name: string;
  type: 'ai_evaluation' | 'data_security' | 'data_processing' | 'bug_testing' | 'custom';
  manager_id: number | null; manager_name?: string;
  status: 'planning' | 'in_progress' | 'testing' | 'delivered' | 'completed' | 'cancelled';
  priority: 'low' | 'medium' | 'high' | 'urgent'; progress: number;
  start_date: string | null; end_date: string | null; description: string | null;
  created_by: number | null; created_at: string; updated_at: string; milestones?: ProjectMilestone[];
}

export interface ProjectMilestone {
  id: number; project_id: number; name: string; description: string | null;
  due_date: string | null; completed_at: string | null;
  status: 'pending' | 'in_progress' | 'completed'; sort_order: number; created_at: string;
}

export interface Product {
  id: number; name: string; version: string;
  type: 'ai_evaluation' | 'data_security' | 'data_processing' | 'bug_testing' | 'other';
  description: string | null; features: string | string[] | null;
  status: 'development' | 'testing' | 'released' | 'maintenance' | 'deprecated';
  release_date: string | null; documentation_url: string | null;
  created_by: number | null; creator_name?: string; created_at: string; updated_at: string;
}

export interface PaginatedResponse<T> { list: T[]; total: number; page: number; pageSize: number; }
export interface ApiResponse<T = unknown> { code: number; data?: T; message?: string; }
export interface PageParams { page?: number; pageSize?: number; search?: string; [key: string]: unknown; }
