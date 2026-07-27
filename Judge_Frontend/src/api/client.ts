import axios from 'axios';

const BASE_URL = import.meta.env['VITE_API_BASE_URL'] as string ?? 'http://localhost:8080/api/v1';

export const apiClient = axios.create({
  baseURL: BASE_URL,
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('xenon_judge_token');
  if (token) config.headers['Authorization'] = `Bearer ${token}`;
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('xenon_judge_token');
      localStorage.removeItem('xenon_judge');
      window.location.href = '/login';
    }
    return Promise.reject(error instanceof Error ? error : new Error(String(error)));
  }
);

// ─── Keep-alive: ping /health to prevent Render cold starts ──────────────────
const HEALTH_URL = (import.meta.env['VITE_API_BASE_URL'] as string ?? '').replace('/api/v1', '/health');
const pingBackend = () => fetch(HEALTH_URL, { method: 'GET' }).catch(() => {/* silent */});
pingBackend();
setInterval(pingBackend, 14 * 60 * 1000);

export default apiClient;
