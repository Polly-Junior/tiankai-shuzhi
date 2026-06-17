import request from '@/utils/request';
import type { ApiResponse, LoginRequest, LoginResult, User } from '@/types';

export const authApi = {
  login: (data: LoginRequest) => request.post<ApiResponse<LoginResult>>('/auth/login', data),
  logout: () => request.post<ApiResponse>('/auth/logout'),
  getMe: () => request.get<ApiResponse<User>>('/auth/me'),
  changePassword: (oldPassword: string, newPassword: string) => request.put<ApiResponse>('/auth/password', { oldPassword, newPassword }),
};
