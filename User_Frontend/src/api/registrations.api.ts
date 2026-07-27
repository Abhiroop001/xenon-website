import apiClient from './client';
import type { ApiResponse, Registration, RegistrationFormData } from '../types';

export interface RegisterForEventPayload {
  eventId: string;
  hasAcceptedTerms: boolean;
  formData: RegistrationFormData;
}

export const registrationsApi = {
  register: (payload: RegisterForEventPayload) =>
    apiClient.post<ApiResponse<Registration>>('/registrations', payload),

  getMyRegistrations: () =>
    apiClient.get<ApiResponse<Registration[]>>('/registrations/me'),

  checkRegistration: (eventId: string) =>
    apiClient.get<ApiResponse<{ isRegistered: boolean; registration: Registration | null }>>(
      `/registrations/check/${eventId}`
    ),
};
