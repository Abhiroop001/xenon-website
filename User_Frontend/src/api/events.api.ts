import apiClient from './client';
import type { ApiResponse, Event } from '../types';

export const eventsApi = {
  getByProgram: (programId: string) =>
    apiClient.get<ApiResponse<Event[]>>(`/events/program/${programId}`),

  getById: (id: string) =>
    apiClient.get<ApiResponse<Event>>(`/events/${id}`),
};
