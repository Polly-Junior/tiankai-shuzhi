import request from '@/utils/request';
import type { ApiResponse, Supplier, PaginatedResponse, PageParams } from '@/types';

export const supplierApi = {
  list: (params: PageParams) => request.get<ApiResponse<PaginatedResponse<Supplier>>>('/suppliers', { params }),
  options: () => request.get<ApiResponse<{ id: number; name: string }[]>>('/suppliers/options'),
  getById: (id: number) => request.get<ApiResponse<Supplier & { contracts?: unknown[] }>>(`/suppliers/${id}`),
  create: (data: Partial<Supplier>) => request.post<ApiResponse<{ id: number }>>('/suppliers', data),
  update: (id: number, data: Partial<Supplier>) => request.put<ApiResponse>(`/suppliers/${id}`, data),
  delete: (id: number) => request.delete<ApiResponse>(`/suppliers/${id}`),
};
