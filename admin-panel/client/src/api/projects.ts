import request from '@/utils/request';
import type { ApiResponse, Project, ProjectMilestone, PaginatedResponse, PageParams } from '@/types';

export const projectApi = {
  list: (params: PageParams) => request.get<ApiResponse<PaginatedResponse<Project>>>('/projects', { params }),
  getStats: () => request.get<ApiResponse<{ total: number; byStatus: { status: string; count: number }[]; byType: { type: string; count: number }[]; avgProgress: number }>>('/projects/stats'),
  getById: (id: number) => request.get<ApiResponse<Project>>(`/projects/${id}`),
  create: (data: Partial<Project>) => request.post<ApiResponse<{ id: number }>>('/projects', data),
  update: (id: number, data: Partial<Project>) => request.put<ApiResponse>(`/projects/${id}`, data),
  delete: (id: number) => request.delete<ApiResponse>(`/projects/${id}`),
  addMilestone: (projectId: number, data: Partial<ProjectMilestone>) => request.post<ApiResponse<{ id: number }>>(`/projects/${projectId}/milestones`, data),
  updateMilestone: (projectId: number, milestoneId: number, data: Partial<ProjectMilestone>) => request.put<ApiResponse>(`/projects/${projectId}/milestones/${milestoneId}`, data),
  deleteMilestone: (projectId: number, milestoneId: number) => request.delete<ApiResponse>(`/projects/${projectId}/milestones/${milestoneId}`),
};
