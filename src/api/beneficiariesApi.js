import apiClient from './client';

export const beneficiariesApi = {
  // Distributor manual search ONLY (returns { id, fullName, conditions } minimal payload)
  searchManualMinimal: (params) => apiClient.get('/beneficiaries/search', { params }).then((r) => r.data),

  // Admin rich paginated list & search (supports name, code, phone, familyCode, headName)
  listAdmin: (params) => apiClient.get('/beneficiaries', { params }).then((r) => r.data),
  getDetailsAdmin: (id) => apiClient.get(`/beneficiaries/${id}`).then((r) => r.data.data),
  createAdmin: (payload) => apiClient.post('/beneficiaries', payload).then((r) => r.data),
  updateAdmin: (id, payload) => apiClient.patch(`/beneficiaries/${id}`, payload).then((r) => r.data),
  reviewEligibilityAdmin: (id, payload) => apiClient.patch(`/beneficiaries/${id}/eligibility`, payload).then((r) => r.data),

  listFamilies: (params) => apiClient.get('/families', { params }).then((r) => r.data),
  addFamilyMember: (familyId, payload) => apiClient.post(`/families/${familyId}/members`, payload).then((r) => r.data),
  removeFamilyMember: (memberId, reason) =>
    apiClient.delete(`/family-members/${memberId}`, { data: { reason } }).then((r) => r.data),
  listCases: (params) => apiClient.get('/beneficiary-cases', { params }).then((r) => r.data.data),

  // Distributor submissions
  submitRequest: (formData) =>
    apiClient.post('/beneficiary-requests', formData, { headers: { 'Content-Type': 'multipart/form-data' } }).then((r) => r.data),
  listMyRequests: (params) => apiClient.get('/beneficiary-requests/my-requests', { params }).then((r) => r.data),
  getMyRequestById: (id) => apiClient.get(`/beneficiary-requests/${id}`).then((r) => r.data.data),
  resubmitRequest: (id, formData) =>
    apiClient
      .patch(`/beneficiary-requests/${id}/resubmit`, formData, { headers: { 'Content-Type': 'multipart/form-data' } })
      .then((r) => r.data),

  // Admin review queue
  listAdminRequests: (params) => apiClient.get('/admin/beneficiary-requests', { params }).then((r) => r.data),
  getAdminRequestById: (id) => apiClient.get(`/admin/beneficiary-requests/${id}`).then((r) => r.data.data),
  updateAdminRequest: (id, payload) => apiClient.patch(`/admin/beneficiary-requests/${id}`, payload).then((r) => r.data),
  markUnderReview: (id) => apiClient.patch(`/admin/beneficiary-requests/${id}/under-review`).then((r) => r.data),
  requestMoreInfo: (id, payload) =>
    apiClient.patch(`/admin/beneficiary-requests/${id}/request-information`, payload).then((r) => r.data),
  rejectRequest: (id, payload) => apiClient.patch(`/admin/beneficiary-requests/${id}/reject`, payload).then((r) => r.data),
  approveRequest: (id, payload) => apiClient.patch(`/admin/beneficiary-requests/${id}/approve`, payload).then((r) => r.data),
};
