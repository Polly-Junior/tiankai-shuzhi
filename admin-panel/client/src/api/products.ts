import request from '@/utils/request';
import type { ApiResponse, Product, PaginatedResponse, PageParams } from '@/types';

export const productApi = {
  list: (params: PageParams) => request.get<ApiResponse<PaginatedResponse<Product>>>('/products', { params }),
  getById: (id: number) => request.get<ApiResponse<Product>>(`/products/${id}`),
  create: (data: Partial<Product>) => request.post<ApiResponse<{ id: number }>>('/products', data),
  update: (id: number, data: Partial<Product>) => request.put<ApiResponse>(`/products/${id}`, data),
  delete: (id: number) => request.delete<ApiResponse>(`/products/${id}`),
};
