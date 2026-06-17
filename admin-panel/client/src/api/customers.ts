import request from '@/utils/request';
import type { ApiResponse, Customer, PaginatedResponse, PageParams } from '@/types';

export const customerApi = {
  list: (params: PageParams) => request.get<ApiResponse<PaginatedResponse<Customer>>>('/customers', { params }),
  all: () => request.get<ApiResponse<{ id: number; name: string }[]>>('/customers/all'),
  getById: (id: number) => request.get<ApiResponse<Customer>>(`/customers/${id}`),
  create: (data: Partial<Customer>) => request.post<ApiResponse<{ id: number }>>('/customers', data),
  update: (id: number, data: Partial<Customer>) => request.put<ApiResponse>(`/customers/${id}`, data),
  delete: (id: number) => request.delete<ApiResponse>(`/customers/${id}`),
};
