import apiClient from './client';
import type { ApiResponse, AuthUser } from '../types';

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
  age: number;
  phone: string;
  address: string;
}

interface AuthResponseData {
  token: string;
  user: AuthUser;
}

export const authApi = {
  login: (payload: LoginPayload) =>
    apiClient.post<ApiResponse<AuthResponseData>>('/auth/user/login', payload),

  register: (payload: RegisterPayload) =>
    apiClient.post<ApiResponse<AuthResponseData>>('/auth/user/register', payload),

  googleOAuth: () => {
    const origin = encodeURIComponent(window.location.origin);
    window.location.href = `${import.meta.env['VITE_API_BASE_URL']}/auth/google?redirect_origin=${origin}`;
  },
};
