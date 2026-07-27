import apiClient from './client';
import type { ApiResponse, Submission } from '../types';

export const submissionsApi = {
  upload: (eventId: string, file: File, onProgress?: (pct: number) => void) => {
    const form = new FormData();
    form.append('eventId', eventId);
    form.append('file', file);

    return apiClient.post<ApiResponse<{
      submissionId: string;
      driveWebViewLink: string;
      driveDownloadLink: string;
      fileType: string;
      fileSizeMB: number;
      submittedAt: string;
      isOverwrite: boolean;
    }>>('/submissions', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 300000, // 5 minutes timeout for large video uploads
      onUploadProgress: (e) => {
        if (onProgress && e.total) {
          onProgress(Math.round((e.loaded * 100) / e.total));
        }
      },
    });
  },

  getMySubmission: (eventId: string) =>
    apiClient.get<ApiResponse<Submission | null>>(`/submissions/me/${eventId}`),
};
