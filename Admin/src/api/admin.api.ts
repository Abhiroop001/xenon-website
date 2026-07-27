import apiClient from './client';
import type { ApiResponse, Program, Event, Judge, GradingAttribute, LeaderboardEntry, AnalyticsOverview } from '../types';

// ─── Auth ─────────────────────────────────────────────────────────────────────

export const authApi = {
  login: (username: string, password: string) =>
    apiClient.post<ApiResponse<{ token: string }>>('/auth/admin/login', { username, password }),
};

// ─── Programs ─────────────────────────────────────────────────────────────────

export const programsApi = {
  getAll:    ()                          => apiClient.get<ApiResponse<Program[]>>('/programs'),
  create:    (form: FormData)            => apiClient.post<ApiResponse<Program>>('/programs', form, { headers: { 'Content-Type': 'multipart/form-data' } }),
  update:    (id: string, data: object)  => apiClient.put<ApiResponse<Program>>(`/programs/${id}`, data),
  remove:    (id: string)                => apiClient.delete<ApiResponse>(`/programs/${id}`),
};

// ─── Events ───────────────────────────────────────────────────────────────────

export const eventsApi = {
  getAll:      ()                              => apiClient.get<ApiResponse<Event[]>>('/events'),
  getByProgram: (programId: string)            => apiClient.get<ApiResponse<Event[]>>(`/events/program/${programId}`),
  create:      (data: object)                  => apiClient.post<ApiResponse<Event>>('/events', data),
  update:      (id: string, data: object)      => apiClient.put<ApiResponse<Event>>(`/events/${id}`, data),
  setStatus:   (id: string, status: string)    => apiClient.patch<ApiResponse<Event>>(`/events/${id}/status`, { status }),
  remove:      (id: string)                    => apiClient.delete<ApiResponse>(`/events/${id}`),
};

// ─── Judges ───────────────────────────────────────────────────────────────────

export const judgesApi = {
  getAll:       ()                              => apiClient.get<ApiResponse<Judge[]>>('/admin/judges'),
  create:       (data: object)                  => apiClient.post<ApiResponse<Judge>>('/admin/judges', data),
  deactivate:   (id: string)                    => apiClient.patch<ApiResponse<Judge>>(`/admin/judges/${id}/deactivate`),
  remove:       (id: string)                    => apiClient.delete<ApiResponse>(`/admin/judges/${id}`),
  assignEvents: (id: string, eventIds: string[]) => apiClient.patch<ApiResponse<Judge>>(`/admin/judges/${id}/assign-events`, { eventIds }),
};

// ─── Grading Attributes ───────────────────────────────────────────────────────

export const gradingApi = {
  getByEvent:     (eventId: string)          => apiClient.get<ApiResponse<GradingAttribute[]>>(`/admin/grading-attributes/${eventId}`),
  create:         (data: object)             => apiClient.post<ApiResponse<GradingAttribute>>('/admin/grading-attributes', data),
  update:         (id: string, data: object) => apiClient.put<ApiResponse<GradingAttribute>>(`/admin/grading-attributes/${id}`, data),
  remove:         (id: string)               => apiClient.delete<ApiResponse>(`/admin/grading-attributes/${id}`),
  getEventGrades: (eventId: string)          => apiClient.get<ApiResponse<any[]>>(`/grades/event/${eventId}`),
};

// ─── Users ──────────────────────────────────────────────────────────────────────

export const usersApi = {
  getAll: ()                           => apiClient.get<ApiResponse<any[]>>('/admin/users'),
  create: (data: object)               => apiClient.post<ApiResponse<any>>('/admin/users', data),
  update: (id: string, data: object)   => apiClient.put<ApiResponse<any>>(`/admin/users/${id}`, data),
  remove: (id: string)                 => apiClient.delete<ApiResponse>(`/admin/users/${id}`),
};

export const registrationsApi = {
  getByEvent: (eventId: string) => apiClient.get<ApiResponse<any[]>>(`/registrations/event/${eventId}`),
};

export const submissionsApi = {
  getByEvent: (eventId: string) => apiClient.get<ApiResponse<any[]>>(`/submissions/admin/event/${eventId}`),
};

// ─── Leaderboard & Analytics ──────────────────────────────────────────────────

export const analyticsApi = {
  getOverview:    ()                => apiClient.get<ApiResponse<AnalyticsOverview>>('/admin/analytics'),
  getLeaderboard: (eventId: string) => apiClient.get<ApiResponse<LeaderboardEntry[]>>(`/admin/analytics/leaderboard/${eventId}`),
  getUserGrades:  (eventId: string, userId: string) => apiClient.get<ApiResponse<any[]>>(`/admin/analytics/grades/${eventId}/${userId}`),
};

export const adminApi = {
  clearCache: () => apiClient.post<ApiResponse>('/admin/clear-cache'),
};
