import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { MonitorSmartphone, LogOut, Trash2, RefreshCw } from 'lucide-react';
import { authApi } from '../api/authApi';
import { useAuth } from '../context/AuthContext';
import { extractApiError, formatDateAr } from '../utils/formatters';
import StatusBadge from './StatusBadge';
import ConfirmationDialog from './ConfirmationDialog';

export default function SessionsSecurityPanel() {
  const { logoutAll } = useAuth();
  const navigate = useNavigate();
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [confirmLogoutAll, setConfirmLogoutAll] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [busyAll, setBusyAll] = useState(false);

  const loadSessions = useCallback(async () => {
    setLoading(true);
    try {
      const list = await authApi.listSessions();
      setSessions(Array.isArray(list) ? list : []);
    } catch (err) {
      toast.error(extractApiError(err, 'تعذر تحميل الجلسات النشطة'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  const handleRevokeOne = async (session) => {
    setBusyId(session.id);
    try {
      await authApi.revokeSession(session.id);
      toast.success('تم إنهاء الجلسة المحددة');
      if (session.isCurrent) {
        navigate('/login', { replace: true });
        return;
      }
      await loadSessions();
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setBusyId(null);
    }
  };

  const handleLogoutAll = async () => {
    setBusyAll(true);
    try {
      await logoutAll();
      toast.success('تم تسجيل الخروج من جميع الأجهزة بنجاح');
      navigate('/login', { replace: true });
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setBusyAll(false);
      setConfirmLogoutAll(false);
    }
  };

  return (
    <div className="amana-card">
      <div className="amana-card-header d-flex align-items-center justify-content-between gap-2 flex-wrap">
        <div>
          <h2 className="h6 fw-bold mb-0 d-flex align-items-center gap-2">
            <MonitorSmartphone size={17} /> الجلسات النشطة والأمان (صلاحية الجلسة 7 أيام)
          </h2>
          <div className="small text-muted">تبقى الجلسة نشطة تلقائياً لمدة 7 أيام متتالية ما لم تقم بتسجيل الخروج أو إلغائها</div>
        </div>

        <div className="d-flex align-items-center gap-2">
          <button type="button" className="btn btn-sm btn-light border d-flex align-items-center gap-1" onClick={loadSessions} disabled={loading}>
            <RefreshCw size={14} /> تحديث
          </button>
          <button
            type="button"
            className="btn btn-sm btn-outline-danger d-flex align-items-center gap-1"
            onClick={() => setConfirmLogoutAll(true)}
          >
            <LogOut size={14} /> تسجيل الخروج من كل الأجهزة
          </button>
        </div>
      </div>

      <div className="amana-card-body">
        {loading ? (
          <div className="text-center py-3 small text-muted">جاري تحميل الجلسات النشطة...</div>
        ) : sessions.length === 0 ? (
          <div className="text-center py-3 small text-muted">لا توجد جلسات نشطة حالياً</div>
        ) : (
          <div className="table-responsive">
            <table className="table table-sm align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th>الجهاز / المتصفح</th>
                  <th>عنوان IP</th>
                  <th>بدء الجلسة</th>
                  <th>آخر استخدام</th>
                  <th>تنتهي في</th>
                  <th className="text-end">إجراء</th>
                </tr>
              </thead>
              <tbody>
                {sessions.map((s) => (
                  <tr key={s.id}>
                    <td className="small">
                      <div className="fw-semibold text-truncate" style={{ maxWidth: 260 }} title={s.userAgent || ''}>
                        {s.userAgent || 'متصفح ويب'}
                      </div>
                      {s.isCurrent && <StatusBadge customLabel="الجلسة الحالية" customTone="success" />}
                    </td>
                    <td className="small tabular-nums text-muted">{s.ipAddress || '—'}</td>
                    <td className="small tabular-nums">{formatDateAr(s.createdAt)}</td>
                    <td className="small tabular-nums">{formatDateAr(s.lastUsedAt)}</td>
                    <td className="small tabular-nums">{formatDateAr(s.expiresAt)}</td>
                    <td className="text-end">
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-danger d-inline-flex align-items-center gap-1"
                        onClick={() => handleRevokeOne(s)}
                        disabled={busyId === s.id}
                      >
                        <Trash2 size={13} />
                        <span>{busyId === s.id ? '...' : s.isCurrent ? 'خروج' : 'إنهاء'}</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmationDialog
        open={confirmLogoutAll}
        title="تسجيل الخروج من جميع الأجهزة"
        message="هل أنت متأكد من رغبتك في إنهاء جميع الجلسات النشطة على كل المتصفحات والأجهزة؟ ستحتاج إلى إعادة تسجيل الدخول في كل جهاز."
        confirmLabel="تسجيل الخروج من الكل"
        loading={busyAll}
        onConfirm={handleLogoutAll}
        onCancel={() => setConfirmLogoutAll(false)}
      />
    </div>
  );
}
