import request from '@/utils/request';
import type { ApiResponse, User, PaginatedResponse, PageParams } from '@/types';

export const userApi = {
  list: (params: PageParams) => request.get<ApiResponse<PaginatedResponse<User>>>('/users', { params }),
  getById: (id: number) => request.get<ApiResponse<User>>(`/users/${id}`),
  create: (data: Partial<User> & { password: string }) => request.post<ApiResponse<{ id: number }>>('/users', data),
  update: (id: number, data: Partial<User>) => request.put<ApiResponse>(`/users/${id}`, data),
  delete: (id: number) => request.delete<ApiResponse>(`/users/${id}`),
  resetPassword: (id: number) => request.put<ApiResponse>(`/users/${id}/reset-password`),
};
