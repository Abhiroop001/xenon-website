import apiClient from './client';
import type { ApiResponse, AuthJudge } from '../types';

export const authApi = {
  login: (judgeId: string, password: string) =>
    apiClient.post<ApiResponse<{ token: string; judge: AuthJudge }>>('/auth/judge/login', { judgeId, password }),
};
