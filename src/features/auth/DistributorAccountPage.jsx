import React, { useState } from 'react';
import { toast } from 'react-toastify';
import { KeyRound } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { authApi } from '../../api/authApi';
import { extractApiError } from '../../utils/formatters';
import StatusBadge from '../../components/StatusBadge';
import SessionsSecurityPanel from '../../components/SessionsSecurityPanel';

export default function DistributorAccountPage() {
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
    <div className="d-flex flex-column gap-3">
      <div>
        <h1 className="h4 fw-bold mb-1">حسابي</h1>
        <p className="small text-muted mb-0">بيانات حساب المندوب وإدارة كلمة المرور والجلسات النشطة</p>
      </div>

      <div className="amana-card">
        <div className="amana-card-body">
          <div className="row g-3 small">
            <div className="col-6 col-md-4"><strong>الاسم:</strong> {user?.name}</div>
            <div className="col-6 col-md-4"><strong>الكود:</strong> <span className="tabular-nums">{user?.code}</span></div>
            <div className="col-6 col-md-4"><strong>البريد:</strong> {user?.email}</div>
            <div className="col-6 col-md-4"><strong>الهاتف:</strong> <span className="tabular-nums">{user?.phone}</span></div>
            <div className="col-6 col-md-4"><strong>المحافظة:</strong> {user?.governorate || '—'}</div>
            <div className="col-6 col-md-4">
              <strong>الحالة:</strong> <StatusBadge customLabel={user?.status === 'active' ? 'حساب نشط' : user?.status} customTone="success" />
            </div>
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
