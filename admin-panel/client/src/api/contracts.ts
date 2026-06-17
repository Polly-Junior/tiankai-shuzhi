import request from '@/utils/request';
import type { ApiResponse, Contract, PaginatedResponse, PageParams } from '@/types';

export const contractApi = {
  list: (params: PageParams) => request.get<ApiResponse<PaginatedResponse<Contract>>>('/contracts', { params }),
  getById: (id: number) => request.get<ApiResponse<Contract>>(`/contracts/${id}`),
  create: (data: Partial<Contract>) => request.post<ApiResponse<{ id: number }>>('/contracts', data),
  update: (id: number, data: Partial<Contract>) => request.put<ApiResponse>(`/contracts/${id}`, data),
  delete: (id: number) => request.delete<ApiResponse>(`/contracts/${id}`),
};
