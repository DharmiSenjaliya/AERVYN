/**
 * AERVYN: ECHOES OF TIME — Centralized Frontend Configuration
 * Single source of truth for application version, environment mode, API base URL, and storage URLs.
 * Never place secrets or private keys inside VITE_* browser environment variables.
 */

export const APP_VERSION = import.meta.env.VITE_APP_VERSION || '1.0.0-rc.2';
export const APP_NAME = import.meta.env.VITE_APP_NAME || 'AERVYN: ECHOES OF TIME';
export const APP_ENV = import.meta.env.VITE_APP_ENV || (import.meta.env.DEV ? 'development' : 'production');

// In production, prefer explicit VITE_API_URL / VITE_API_BASE_URL, or default to same-origin '/api'
const defaultApiUrl = import.meta.env.DEV ? 'http://127.0.0.1:8000/api' : '/api';
export const API_BASE_URL = (
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  defaultApiUrl
).replace(/\/+$/, '');

export const STORAGE_URL = (import.meta.env.VITE_STORAGE_URL || '').replace(/\/+$/, '');

export function resolveStorageAssetUrl(path) {
  if (!path) return '';
  if (/^https?:\/\//i.test(path)) return path;
  if (!STORAGE_URL) return path;
  return `${STORAGE_URL}${path.startsWith('/') ? path : '/' + path}`;
}
