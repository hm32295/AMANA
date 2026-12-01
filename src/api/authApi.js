import apiClient from './client';

export const authApi = {
  getStatus: () => apiClient.get('/auth/status').then((r) => r.data.data),
  bootstrapAdmin: (payload) => apiClient.post('/auth/bootstrap-admin', payload).then((r) => r.data),
  login: (payload) => apiClient.post('/auth/login', payload).then((r) => r.data),
  refresh: () => apiClient.post('/auth/refresh', {}, { _skipAuthRefresh: true }).then((r) => r.data),
  logout: () => apiClient.post('/auth/logout', {}, { _skipAuthRefresh: true }).then((r) => r.data),
  logoutAll: () => apiClient.post('/auth/logout-all').then((r) => r.data),
  listSessions: () => apiClient.get('/auth/sessions').then((r) => r.data.data),
  revokeSession: (sessionId) => apiClient.delete(`/auth/sessions/${sessionId}`).then((r) => r.data),
  getMe: () => apiClient.get('/auth/me').then((r) => r.data.data),
  changePassword: (payload) => apiClient.post('/auth/change-password', payload).then((r) => r.data),
  verifyEmail: (payload) => apiClient.post('/auth/verify-email', payload).then((r) => r.data),
  resendVerification: (payload) => apiClient.post('/auth/resend-verification', payload).then((r) => r.data),
  requestPasswordReset: (email) => apiClient.post('/auth/request-password-reset', { email }).then((r) => r.data),
  resetPassword: (payload) => apiClient.post('/auth/reset-password', payload).then((r) => r.data),

  // Multi-Admin Management (RBAC: MANAGE_ADMINS / SUPER_ADMIN)
  listAdmins: () => apiClient.get('/admins').then((r) => r.data.data),
  createAdmin: (payload) => apiClient.post('/admins', payload).then((r) => r.data),
  resendAdminVerification: (id) => apiClient.post(`/admins/${id}/resend-verification`).then((r) => r.data),
  activateAdmin: (id) => apiClient.patch(`/admins/${id}/activate`).then((r) => r.data),
  deactivateAdmin: (id) => apiClient.patch(`/admins/${id}/deactivate`).then((r) => r.data),
  updateAdminPermissions: (id, payload) => apiClient.patch(`/admins/${id}/permissions`, payload).then((r) => r.data),
  getAdminActivity: (id, params) => apiClient.get(`/admins/${id}/activity`, { params }).then((r) => r.data),

  // Distributors
  listDistributors: () => apiClient.get('/distributors').then((r) => r.data.data),
  createDistributor: (payload) => apiClient.post('/distributors', payload).then((r) => r.data),
  updateDistributor: (id, payload) => apiClient.patch(`/distributors/${id}`, payload).then((r) => r.data),

  // Audit & Settings
  listAuditLogs: (params) => apiClient.get('/audit-logs', { params }).then((r) => r.data),
  getSettings: () => apiClient.get('/settings').then((r) => r.data.data),
  updateVerificationPolicy: (payload) => apiClient.patch('/settings/verification-policy', payload).then((r) => r.data),
  updateDistributorSubmissionPolicy: (payload) =>
    apiClient.patch('/settings/distributor-submission-policy', payload).then((r) => r.data),
};
