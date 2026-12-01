import axios from 'axios';

let inMemoryToken = null;
let onTokenRefreshedCallback = null;
let onSessionExpiredCallback = null;
let refreshPromise = null;

const SKIP_REFRESH_PATHS = [
  '/auth/status',
  '/auth/login',
  '/auth/bootstrap-admin',
  '/auth/refresh',
  '/auth/logout',
  '/auth/verify-email',
  '/auth/resend-verification',
  '/auth/request-password-reset',
  '/auth/reset-password',
];

export function setAuthToken(token) {
  inMemoryToken = token || null;
}

export function getAuthToken() {
  return inMemoryToken;
}

export function setOnTokenRefreshed(cb) {
  onTokenRefreshedCallback = cb;
}

export function setOnSessionExpired(cb) {
  onSessionExpiredCallback = cb;
}

export function clearPendingRefresh() {
  refreshPromise = null;
}

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  timeout: 30000,
  withCredentials: true,
});

function shouldSkipRefresh(url = '') {
  return SKIP_REFRESH_PATHS.some((path) => String(url).includes(path));
}

async function performSingleFlightRefresh() {
  if (!refreshPromise) {
    refreshPromise = apiClient
      .post('/auth/refresh', {}, { withCredentials: true, _skipAuthRefresh: true })
      .then((res) => {
        const data = res?.data?.data || {};
        if (!data.token) {
          throw new Error('Refresh returned no access token');
        }
        inMemoryToken = data.token;
        if (typeof onTokenRefreshedCallback === 'function') {
          onTokenRefreshedCallback(data.user, data.token, data);
        }
        return data.token;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

apiClient.interceptors.request.use((config) => {
  if (inMemoryToken) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${inMemoryToken}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const status = error?.response?.status;
    const originalRequest = error?.config || {};

    if (
      status === 401 &&
      !originalRequest._retry &&
      !originalRequest._skipAuthRefresh &&
      !shouldSkipRefresh(originalRequest.url)
    ) {
      originalRequest._retry = true;
      try {
        const newToken = await performSingleFlightRefresh();
        originalRequest.headers = originalRequest.headers || {};
        originalRequest.headers.Authorization = `Bearer ${newToken}`;
        return apiClient(originalRequest);
      } catch (refreshError) {
        inMemoryToken = null;
        if (typeof onSessionExpiredCallback === 'function') {
          onSessionExpiredCallback(refreshError);
        }
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export default apiClient;
