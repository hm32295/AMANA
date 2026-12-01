import apiClient from './client';

export const reportsApi = {
  getOverview: (params) => apiClient.get('/reports/overview', { params }).then((r) => r.data.data),
  getDistributorsSummary: (params) => apiClient.get('/reports/distributors', { params }).then((r) => r.data.data),
  getSingleDistributor: (distributorId, params) =>
    apiClient.get(`/reports/distributors/${distributorId}`, { params }).then((r) => r.data.data),
  getAssistanceTypeReport: (type, params) =>
    apiClient.get(`/reports/assistance-types/${type}`, { params }).then((r) => r.data.data),
  getBulkAssignments: (params) => apiClient.get('/reports/bulk-assignments', { params }).then((r) => r.data.data),
  getDistributions: (params) => apiClient.get('/reports/distributions', { params }).then((r) => r.data.data),
  getBeneficiaryHistory: (beneficiaryId, params) =>
    apiClient.get(`/reports/beneficiaries/${beneficiaryId}/history`, { params }).then((r) => r.data.data),
  getTraceability: (disbursementId) =>
    apiClient.get(`/reports/trace/${disbursementId}`).then((r) => r.data.data),
  exportExcel: (params) =>
    apiClient.get('/reports/export/excel', { params, responseType: 'blob' }).then((r) => r.data),
  exportPdf: (params) =>
    apiClient.get('/reports/export/pdf', { params, responseType: 'blob' }).then((r) => r.data),
};
