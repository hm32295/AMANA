import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LoadingState } from '../components/FeedbackStates';
import { ADMIN_ROLES, isAdminRole } from '../constants/amana';

export default function ProtectedRoute({ allowedRoles, requiredPermissions, children }) {
  const { user, isAuthenticated, authStatus, hasPermission } = useAuth();

  if (authStatus.loading) {
    return <LoadingState message="جاري استعادة والتحقق من الجلسة..." />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles) {
    const normalizedAllowed = new Set(allowedRoles);
    if (normalizedAllowed.has('admin') || normalizedAllowed.has('super_admin')) {
      ADMIN_ROLES.forEach((r) => normalizedAllowed.add(r));
    }
    if (!normalizedAllowed.has(user.role)) {
      return <Navigate to={isAdminRole(user.role) ? '/admin/dashboard' : '/distributor/distribute'} replace />;
    }
  }

  if (requiredPermissions && requiredPermissions.length > 0 && isAdminRole(user.role)) {
    if (!hasPermission(...requiredPermissions)) {
      return (
        <div className="amana-card">
          <div className="amana-card-body text-center py-5">
            <h2 className="h5 fw-bold text-danger mb-2">غير مصرح لك بالوصول إلى هذه الصفحة</h2>
            <p className="small text-muted mb-0">تحتاج إلى صلاحيات إضافية من المدير العام للوصول إلى هذا القسم.</p>
          </div>
        </div>
      );
    }
  }

  return children;
}
