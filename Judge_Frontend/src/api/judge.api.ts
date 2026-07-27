import apiClient from './client';
import type { ApiResponse, Submission, GradingAttribute, Grade } from '../types';

export const judgeApi = {
  // Submissions assigned to this judge for an event
  getSubmissions: (eventId: string) =>
    apiClient.get<ApiResponse<Submission[]>>(`/submissions/event/${eventId}`),

  // Grading attributes for an event (judge-accessible mirror of the admin endpoint)
  getGradingAttributes: (eventId: string) =>
    apiClient.get<ApiResponse<GradingAttribute[]>>(`/grades/attributes/${eventId}`),

  // Get judge's existing grade for a submission
  getMyGrade: (submissionId: string) =>
    apiClient.get<ApiResponse<Grade | null>>(`/grades/submission/${submissionId}`),

  // Submit or update a grade
  submitGrade: (submissionId: string, scores: Array<{ attributeId: string; score: number }>) =>
    apiClient.post<ApiResponse<Grade>>('/grades', { submissionId, scores }),
};
