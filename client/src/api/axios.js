import axios from 'axios';
import { toast } from 'sonner';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api/v1',
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('ams-token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    if (error.response?.status === 401) {
      // If unauthenticated or token expired, trigger logout if needed
      if (!window.location.pathname.includes('/login') && !window.location.pathname.includes('/register') && !window.location.pathname.includes('/invite')) {
        localStorage.removeItem('ams-token');
        localStorage.removeItem('ams-user');
        window.location.href = '/login?expired=1';
      }
    }
    if (error.response?.status === 402) {
      let currentUser = null;
      try {
        currentUser = JSON.parse(localStorage.getItem('ams-user') || 'null');
      } catch (_) {
        currentUser = null;
      }

      if (currentUser?.role === 'OWNER') {
        const msg =
          error.response?.data?.message ||
          'Maintenance license expired. Workspace is in Read-Only mode.';
        toast.error(msg, {
          id: 'license-expired-402',
          duration: 6000,
          action: {
            label: 'Renew License',
            onClick: () => {
              if (!window.location.pathname.includes('/settings/license')) {
                window.location.href = '/settings/license';
              }
            },
          },
        });
      } else {
        toast.error(
          'Workspace is currently in read-only mode. Please contact your property owner.',
          {
            id: 'license-expired-402',
            duration: 6000,
          }
        );
      }
    }
    const errPayload = error.response?.data || {};
    const message = errPayload.message || errPayload.error || error.message || 'An unexpected error occurred';
    const enhancedError = new Error(message);
    enhancedError.response = error.response;
    enhancedError.data = errPayload;
    enhancedError.status = error.response?.status;
    return Promise.reject(enhancedError);
  }
);

export default api;
