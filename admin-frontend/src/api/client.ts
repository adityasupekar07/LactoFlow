import axios from 'axios';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1').replace(/\/+$/, '');

export const adminApi = axios.create({
  baseURL: `${API_BASE}/super-admin`,
  withCredentials: true,
  timeout: 20000,
  headers: {
    'Content-Type': 'application/json',
  },
});

adminApi.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error?.response?.data?.message ||
      error?.message ||
      'Unexpected error communicating with server';
    const err = new Error(message) as Error & { status?: number; code?: string };
    err.status = error?.response?.status;
    err.code = error?.response?.data?.code;
    return Promise.reject(err);
  }
);

export function unwrapData<T>(res: { data: { data: T } }): T {
  return res.data.data;
}
