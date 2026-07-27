import apiClient from './client';
import type { ApiResponse, UserDashboard } from '../types';

export const userApi = {
  getMe: () =>
    apiClient.get<ApiResponse<UserDashboard>>('/users/me'),

  updateProfile: (updates: Partial<Pick<UserDashboard, 'fullName' | 'phone' | 'address'>>) =>
    apiClient.patch<ApiResponse<UserDashboard>>('/users/me', updates),
};
