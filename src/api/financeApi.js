import apiClient from './client';

export const financeApi = {
  // Donation types
  listDonationTypes: (includeInactive = false) =>
    apiClient.get('/donation-types', { params: { includeInactive } }).then((r) => r.data.data),
  createDonationType: (payload) => apiClient.post('/donation-types', payload).then((r) => r.data),
  updateDonationType: (id, payload) => apiClient.patch(`/donation-types/${id}`, payload).then((r) => r.data),
  deleteDonationType: (id) => apiClient.delete(`/donation-types/${id}`).then((r) => r.data),

  // Donations & Authoritative Balances
  getDonationBalances: (params) => apiClient.get('/donations/balances', { params }).then((r) => r.data.data),
  listDonations: (params) => apiClient.get('/donations', { params }).then((r) => r.data),
  createDonation: (payload) => {
    if (payload instanceof FormData) {
      return apiClient.post('/donations', payload, { headers: { 'Content-Type': 'multipart/form-data' } }).then((r) => r.data);
    }
    return apiClient.post('/donations', payload).then((r) => r.data);
  },

  // Allocations & Bulk Assignments (No Campaigns)
  listAllocations: (params) => apiClient.get('/allocations', { params }).then((r) => r.data.data),
  createAllocation: (payload) => apiClient.post('/allocations', payload).then((r) => r.data),
  listAssignments: (params) => apiClient.get('/assignments', { params }).then((r) => r.data.data),
  getAssignmentDetails: (id) => apiClient.get(`/assignments/${id}`).then((r) => r.data.data),
  createAssignment: (payload) => apiClient.post('/assignments', payload).then((r) => r.data),
  createBulkAssignment: (payload) => apiClient.post('/assignments/bulk', payload).then((r) => r.data),
  reassignAssignmentItems: (id, payload) => apiClient.post(`/assignments/${id}/reassign`, payload).then((r) => r.data),

  // Custody & Ledger
  getCustodyReconciliation: (params) => apiClient.get('/custody/reconciliation', { params }).then((r) => r.data.data),
  transferCustody: (payload) => apiClient.post('/custody/transfer', payload).then((r) => r.data),
  returnCustody: (payload) => apiClient.post('/custody/return', payload).then((r) => r.data),
  recordAdjustment: (payload) => apiClient.post('/custody/adjustment', payload).then((r) => r.data),
  listFinancialLedger: (params) => apiClient.get('/financial-ledger', { params }).then((r) => r.data),

  // Distributions, Verification & Receipts
  getDistributionContext: (beneficiaryId) =>
    apiClient.get(`/disbursements/context/${beneficiaryId}`).then((r) => r.data.data),
  startDisbursement: (assignmentItemId) =>
    apiClient.post('/disbursements/start', { assignmentItemId }).then((r) => r.data),
  verifyOtp: (id, code) => apiClient.post(`/disbursements/${id}/verify-otp`, { code }).then((r) => r.data),
  resendOtp: (id) => apiClient.post(`/disbursements/${id}/resend-otp`).then((r) => r.data),
  verifyQr: (id, token) => apiClient.post(`/disbursements/${id}/verify-qr`, { token }).then((r) => r.data),
  confirmHandover: (id, payload = {}) =>
    apiClient
      .post(`/disbursements/${id}/confirm-handover`, {
        physicalHandoverConfirmed: true,
        ...payload,
      })
      .then((r) => r.data),
  reviewUnverified: (id, payload = {}) =>
    apiClient
      .post(`/disbursements/${id}/review-unverified`, {
        ...payload,
        decision: payload.decision ? String(payload.decision).toLowerCase() : payload.decision,
        reason: payload.reason ?? payload.notes ?? '',
      })
      .then((r) => r.data),
  recordFailedAttempt: (assignmentItemId, payload = {}) =>
    apiClient
      .post(`/disbursements/assignment-items/${assignmentItemId}/fail`, {
        ...payload,
        failureReason: payload.failureReason || payload.reason || '',
      })
      .then((r) => r.data),
  requestException: (id, payload) => apiClient.post(`/disbursements/${id}/exception`, payload).then((r) => r.data),
  reverseDisbursement: (id, reason) => apiClient.post(`/disbursements/${id}/reverse`, { reason }).then((r) => r.data),

  listDeliveryAttempts: () => apiClient.get('/delivery-attempts').then((r) => r.data.data),
  listReceipts: (params) => apiClient.get('/receipts', { params }).then((r) => r.data.data),
  verifyReceiptByRef: (ref) => apiClient.get(`/receipts/verify/${encodeURIComponent(ref)}`).then((r) => r.data.data),
  downloadReceiptPdf: (id) =>
    apiClient.get(`/receipts/${id}/pdf`, { responseType: 'blob' }).then((r) => r.data),
};
