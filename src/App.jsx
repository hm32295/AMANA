import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import { AuthProvider, useAuth } from './context/AuthContext';
import { I18nProvider } from './context/I18nContext';
import ProtectedRoute from './routes/ProtectedRoute';
import AdminLayout from './layouts/AdminLayout';
import DistributorLayout from './layouts/DistributorLayout';
import { ADMIN_ROLES, isAdminRole, PERMISSIONS } from './constants/amana';

import LoginPage from './features/auth/LoginPage';
import ForgotPasswordPage from './features/auth/ForgotPasswordPage';
import ResetPasswordPage from './features/auth/ResetPasswordPage';
import VerifyEmailPage from './features/auth/VerifyEmailPage';
import AdminAccountPage from './features/auth/AdminAccountPage';
import DistributorAccountPage from './features/auth/DistributorAccountPage';
import AdminsPage from './features/admins/AdminsPage';
import AdminDashboardPage from './features/dashboard/AdminDashboardPage';
import DonationsPage from './features/donations/DonationsPage';
import DonationTypesPage from './features/donation-types/DonationTypesPage';
import BeneficiariesPage from './features/beneficiaries/BeneficiariesPage';
import BeneficiaryRequestsAdminPage from './features/beneficiary-requests/BeneficiaryRequestsAdminPage';
import DistributorSubmissionsPage from './features/beneficiary-requests/DistributorSubmissionsPage';
import DistributorsPage from './features/distributors/DistributorsPage';
import AllocationsPage from './features/allocations/AllocationsPage';
import AssignmentsPage from './features/assignments/AssignmentsPage';
import CustodyPage from './features/custody/CustodyPage';
import DistributorCustodyPage from './features/custody/DistributorCustodyPage';
import AdminDistributionsPage from './features/distributions/AdminDistributionsPage';
import DistributorDistributionPage from './features/distributions/DistributorDistributionPage';
import DistributorHistoryPage from './features/distributions/DistributorHistoryPage';
import ReceiptsPage from './features/receipts/ReceiptsPage';
import ReportsPage from './features/reports/ReportsPage';
import AuditLogsPage from './features/audit-logs/AuditLogsPage';
import VerificationSettingsPage from './features/settings/VerificationSettingsPage';

function RootRedirect() {
  const { isAuthenticated, user, authStatus } = useAuth();
  if (authStatus.loading) {
    return (
      <div className="min-vh-100 d-flex align-items-center justify-content-center">
        <div className="spinner-border text-primary" />
      </div>
    );
  }
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <Navigate to={isAdminRole(user?.role) ? '/admin/dashboard' : '/distributor/distribute'} replace />;
}

export default function App() {
  return (
    <I18nProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/verify-email" element={<VerifyEmailPage />} />
            <Route path="/" element={<RootRedirect />} />

            {/* Admin Portal (SUPER_ADMIN & Permission-Scoped ADMIN) */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={ADMIN_ROLES}>
                  <AdminLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="/admin/dashboard" replace />} />
              <Route path="dashboard" element={<AdminDashboardPage />} />
              <Route path="account" element={<AdminAccountPage />} />
              <Route
                path="donations"
                element={
                  <ProtectedRoute requiredPermissions={[PERMISSIONS.MANAGE_DONATIONS, PERMISSIONS.MANAGE_ALLOCATIONS, PERMISSIONS.MANAGE_ASSIGNMENTS]}>
                    <DonationsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="donation-types"
                element={
                  <ProtectedRoute requiredPermissions={[PERMISSIONS.MANAGE_DONATION_TYPES]}>
                    <DonationTypesPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="beneficiaries"
                element={
                  <ProtectedRoute requiredPermissions={[PERMISSIONS.MANAGE_BENEFICIARIES, PERMISSIONS.VIEW_REPORTS]}>
                    <BeneficiariesPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="beneficiary-requests"
                element={
                  <ProtectedRoute requiredPermissions={[PERMISSIONS.APPROVE_BENEFICIARY_REQUESTS, PERMISSIONS.MANAGE_BENEFICIARIES]}>
                    <BeneficiaryRequestsAdminPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="distributors"
                element={
                  <ProtectedRoute requiredPermissions={[PERMISSIONS.MANAGE_DISTRIBUTORS]}>
                    <DistributorsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="allocations"
                element={
                  <ProtectedRoute requiredPermissions={[PERMISSIONS.MANAGE_ALLOCATIONS, PERMISSIONS.MANAGE_ASSIGNMENTS]}>
                    <AllocationsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="assignments"
                element={
                  <ProtectedRoute requiredPermissions={[PERMISSIONS.MANAGE_ASSIGNMENTS]}>
                    <AssignmentsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="custody"
                element={
                  <ProtectedRoute requiredPermissions={[PERMISSIONS.MANAGE_CUSTODY, PERMISSIONS.MANAGE_RECONCILIATION]}>
                    <CustodyPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="distributions"
                element={
                  <ProtectedRoute requiredPermissions={[PERMISSIONS.MANAGE_DISTRIBUTIONS, PERMISSIONS.MANAGE_RECONCILIATION]}>
                    <AdminDistributionsPage />
                  </ProtectedRoute>
                }
              />
              <Route path="receipts" element={<ReceiptsPage />} />
              <Route
                path="reports"
                element={
                  <ProtectedRoute requiredPermissions={[PERMISSIONS.VIEW_REPORTS]}>
                    <ReportsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="admins"
                element={
                  <ProtectedRoute requiredPermissions={[PERMISSIONS.MANAGE_ADMINS]}>
                    <AdminsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="audit-logs"
                element={
                  <ProtectedRoute requiredPermissions={[PERMISSIONS.VIEW_AUDIT_LOGS]}>
                    <AuditLogsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="settings"
                element={
                  <ProtectedRoute requiredPermissions={[PERMISSIONS.MANAGE_SETTINGS]}>
                    <VerificationSettingsPage />
                  </ProtectedRoute>
                }
              />
            </Route>

            {/* Simplified 5-Section Distributor Portal */}
            <Route
              path="/distributor"
              element={
                <ProtectedRoute allowedRoles={['distributor']}>
                  <DistributorLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="/distributor/distribute" replace />} />
              <Route path="account" element={<DistributorAccountPage />} />
              <Route path="custody" element={<DistributorCustodyPage />} />
              <Route path="distribute" element={<DistributorDistributionPage />} />
              <Route path="submissions" element={<DistributorSubmissionsPage />} />
              <Route path="history" element={<DistributorHistoryPage />} />
            </Route>

            <Route path="*" element={<RootRedirect />} />
          </Routes>
          <ToastContainer position="top-left" rtl autoClose={3500} />
        </BrowserRouter>
      </AuthProvider>
    </I18nProvider>
  );
}
