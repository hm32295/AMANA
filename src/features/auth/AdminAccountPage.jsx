import React, { useState } from 'react';
import { toast } from 'react-toastify';
import { KeyRound, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { authApi } from '../../api/authApi';
import { PERMISSION_LIST, ROLES } from '../../constants/amana';
import { extractApiError } from '../../utils/formatters';
import PageHeader from '../../components/PageHeader';
import StatusBadge from '../../components/StatusBadge';
import SessionsSecurityPanel from '../../components/SessionsSecurityPanel';

export default function AdminAccountPage() {
  const { user } = useAuth();
  const [form, setForm] = useState({ currentPassword: '', newPassword: '' });
  const [saving, setSaving] = useState(false);

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await authApi.changePassword(form);
      toast.success('تم تغيير كلمة المرور بنجاح');
      setForm({ currentPassword: '', newPassword: '' });
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="d-flex flex-column gap-4">
      <PageHeader
        title="حسابي والأمان"
        subtitle="بيانات حساب الإدارة والصلاحيات الممنوحة والجلسات النشطة (7 أيام)"
      />

      <div className="amana-card">
        <div className="amana-card-header">
          <h2 className="h6 fw-bold mb-0 d-flex align-items-center gap-2">
            <ShieldCheck size={16} /> ملف الحساب والصلاحيات
          </h2>
        </div>
        <div className="amana-card-body">
          <div className="row g-3 small mb-3">
            <div className="col-md-4"><strong>الاسم:</strong> {user?.name}</div>
            <div className="col-md-4"><strong>الكود:</strong> <span className="tabular-nums">{user?.code}</span></div>
            <div className="col-md-4"><strong>البريد الإلكتروني:</strong> {user?.email}</div>
            <div className="col-md-4"><strong>الهاتف:</strong> <span className="tabular-nums">{user?.phone || '—'}</span></div>
            <div className="col-md-4">
              <strong>الدور:</strong>{' '}
              <StatusBadge
                customLabel={user?.role === ROLES.SUPER_ADMIN ? 'المدير العام الأعلى (Super Admin)' : 'مشرف إدارة (Admin)'}
                customTone={user?.role === ROLES.SUPER_ADMIN ? 'info' : 'success'}
              />
            </div>
            <div className="col-md-4">
              <strong>حالة البريد:</strong>{' '}
              <StatusBadge
                customLabel={user?.emailVerified ? 'بريد موثق' : 'غير موثق'}
                customTone={user?.emailVerified ? 'success' : 'warning'}
              />
            </div>
          </div>

          <div className="small">
            <strong className="d-block mb-2">الصلاحيات الممنوحة:</strong>
            {user?.role === ROLES.SUPER_ADMIN ? (
              <span className="badge text-bg-primary">صلاحيات كاملة غير مقيدة على جميع وحدات النظام</span>
            ) : (
              <div className="d-flex flex-wrap gap-1">
                {(user?.permissions || []).map((p) => {
                  const meta = PERMISSION_LIST.find((item) => item.key === p);
                  return (
                    <span key={p} className="badge text-bg-light border text-dark">
                      {meta ? meta.labelAr : p}
                    </span>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      <form className="amana-card" onSubmit={handleChangePassword}>
        <div className="amana-card-header">
          <h2 className="h6 fw-bold mb-0 d-flex align-items-center gap-2">
            <KeyRound size={16} /> تغيير كلمة المرور
          </h2>
        </div>
        <div className="amana-card-body">
          <div className="row g-3">
            <div className="col-md-6">
              <label className="form-label small fw-semibold">كلمة المرور الحالية</label>
              <input
                type="password"
                required
                className="form-control"
                value={form.currentPassword}
                onChange={(e) => setForm({ ...form, currentPassword: e.target.value })}
              />
            </div>
            <div className="col-md-6">
              <label className="form-label small fw-semibold">كلمة المرور الجديدة (8 أحرف على الأقل)</label>
              <input
                type="password"
                required
                minLength={8}
                className="form-control"
                value={form.newPassword}
                onChange={(e) => setForm({ ...form, newPassword: e.target.value })}
              />
            </div>
          </div>
          <div className="mt-3">
            <button type="submit" className="btn amana-btn-primary" disabled={saving}>
              {saving ? 'جاري التحديث...' : 'تحديث كلمة المرور'}
            </button>
          </div>
        </div>
      </form>

      <SessionsSecurityPanel />
    </div>
  );
}
