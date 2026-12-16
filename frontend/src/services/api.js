import axios from 'axios';
import { API_BASE_URL } from '../config/appConfig';

/**
 * AERVYN Central API Service
 * Configured for Laravel Sanctum REST endpoints across Dev, Demo/Staging, and Production.
 */
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json'
  },
  timeout: 15000
});

// Request interceptor: attach Sanctum Bearer token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('aervyn_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: handle 401 unauthenticated, normalize error messages, and notify global error layer
api.interceptors.response.use(
  (response) => response,
  (error) => {
    let friendlyMessage = 'An unexpected spacetime disturbance occurred. Please retry.';
    let errorKind = 'server';

    if (!error.response) {
      errorKind = error.code === 'ECONNABORTED' ? 'timeout' : 'network';
      friendlyMessage =
        error.code === 'ECONNABORTED'
          ? 'Connection timed out while synchronizing with the server. Please retry.'
          : 'Unable to reach AERVYN servers. Please check your internet connection and try again.';
    } else {
      const status = error.response.status;
      if (status === 401) {
        errorKind = 'auth';
        localStorage.removeItem('aervyn_token');
        localStorage.removeItem('aervyn_user');
        friendlyMessage = 'Your session has expired. Please sign in again.';
      } else if (status === 403) {
        errorKind = 'forbidden';
        friendlyMessage = error.response.data?.message || 'Access restricted. Insufficient permissions.';
      } else if (status === 429) {
        errorKind = 'ratelimit';
        friendlyMessage = 'Too many requests in a short window. Please wait a moment and try again.';
      } else if (status === 422) {
        errorKind = 'validation';
        friendlyMessage = error.response.data?.message || 'Submitted data failed validation.';
      } else if (status === 503 && error.response.data?.maintenance_mode) {
        errorKind = 'maintenance';
        friendlyMessage =
          error.response.data?.message ||
          'AERVYN is undergoing scheduled maintenance. Your saved progress remains safe.';
      } else if (status >= 500) {
        errorKind = 'server';
        friendlyMessage = 'Server encountered a temporary issue. Your saved progress remains safe.';
      } else if (error.response.data?.message) {
        friendlyMessage = error.response.data.message;
      }
    }

    error.userFriendlyMessage = friendlyMessage;

    // Broadcast non-validation critical errors for optional UI recovery toast (never expose raw stack traces)
    if (typeof window !== 'undefined' && ['network', 'timeout', 'server', 'maintenance'].includes(errorKind)) {
      const url = error.config?.url || '';
      const isBackgroundPoll =
        url.includes('/config/') ||
        url.includes('/localization/') ||
        url.includes('/analytics/') ||
        url.includes('/demo/telemetry') ||
        (!localStorage.getItem('aervyn_token') && url.includes('/game/slots'));
      if (!isBackgroundPoll) {
        window.dispatchEvent(
          new CustomEvent('aervyn:api-error', {
            detail: {
              kind: errorKind,
              message: friendlyMessage,
              expectedAvailability: error.response?.data?.expected_availability || '',
              supportContact: error.response?.data?.support_contact || ''
            }
          })
        );
      }
    }

    return Promise.reject(error);
  }
);

export default api;
