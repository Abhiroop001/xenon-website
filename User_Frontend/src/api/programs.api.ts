import apiClient from './client';
import type { ApiResponse, Program } from '../types';

export const programsApi = {
  getAll: () =>
    apiClient.get<ApiResponse<Program[]>>('/programs'),

  getById: (id: string) =>
    apiClient.get<ApiResponse<Program>>(`/programs/${id}`),
};
