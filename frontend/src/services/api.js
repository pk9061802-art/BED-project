import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20000,
});

api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('scr_token') || localStorage.getItem('scr_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const url = error.config?.url || '';
      if (!url.includes('/auth/login') && !url.includes('/auth/register')) {
        localStorage.removeItem('scr_token');
        sessionStorage.removeItem('scr_token');
      }
    }
    return Promise.reject(error);
  }
);

export const resolveAssetUrl = (url) => {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://')) {
    return url;
  }
  const backendOrigin = (import.meta.env.VITE_API_URL || '').replace(/\/api\/?$/, '');
  return backendOrigin ? `${backendOrigin}${url}` : url;
};

export default api;
