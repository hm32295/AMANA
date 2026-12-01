import React, { useState } from 'react';
import { toast } from 'react-toastify';
import { Plus, Edit2 } from 'lucide-react';
import { authApi } from '../../api/authApi';
import { useApi } from '../../hooks/useApi';
import { EGYPT_GOVERNORATES } from '../../constants/amana';
import { extractApiError } from '../../utils/formatters';
import PageHeader from '../../components/PageHeader';
import DataTable from '../../components/DataTable';
import StatusBadge from '../../components/StatusBadge';

export default function DistributorsPage() {
  const { data: distributors, loading, error, reload } = useApi(() => authApi.listDistributors(), []);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    governorate: 'القاهرة',
    address: '',
    notes: '',
    status: 'active',
  });

  const openCreate = () => {
    setEditing(null);
    setForm({ name: '', email: '', phone: '', password: '', governorate: 'القاهرة', address: '', notes: '', status: 'active' });
    setModalOpen(true);
  };

  const openEdit = (d) => {
    setEditing(d);
    setForm({
      name: d.name,
      email: d.email,
      phone: d.phone,
      password: '',
      governorate: d.governorate || 'القاهرة',
      address: d.address || '',
      notes: d.notes || '',
      status: d.status,
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await authApi.updateDistributor(editing.id, {
          name: form.name,
          phone: form.phone,
          governorate: form.governorate,
          address: form.address,
          notes: form.notes,
          status: form.status,
          ...(form.password ? { newPassword: form.password } : {}),
        });
        toast.success('تم تحديث بيانات المندوب');
      } else {
        await authApi.createDistributor(form);
        toast.success('تم إنشاء حساب المندوب بنجاح');
      }
      setModalOpen(false);
      reload();
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    { key: 'code', label: 'الكود', render: (r) => <span className="tabular-nums fw-semibold">{r.code}</span> },
    { key: 'name', label: 'الاسم', render: (r) => <span className="fw-bold">{r.name}</span> },
    { key: 'email', label: 'البريد الإلكتروني' },
    { key: 'phone', label: 'الهاتف', render: (r) => <span className="tabular-nums">{r.phone}</span> },
    { key: 'governorate', label: 'المحافظة' },
    {
      key: 'status',
      label: 'الحالة',
      render: (r) => (
        <StatusBadge
          customLabel={r.status === 'active' ? 'نشط' : r.status === 'suspended' ? 'موقوف' : 'غير نشط'}
          customTone={r.status === 'active' ? 'success' : 'danger'}
        />
      ),
    },
    {
      key: 'actions',
      label: 'إجراءات',
      render: (r) => (
        <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => openEdit(r)}>
          <Edit2 size={14} /> تعديل
        </button>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="إدارة المناديب الميدانيين"
        subtitle="إضافة وتفعيل وإيقاف حسابات المناديب المسؤولين عن التسليم الميداني"
        actions={
          <button type="button" className="btn amana-btn-primary" onClick={openCreate}>
            <Plus size={16} className="ms-1" /> إضافة مندوب جديد
          </button>
        }
      />

      <div className="amana-card">
        <div className="amana-card-body p-0">
          <DataTable columns={columns} rows={distributors || []} loading={loading} error={error} onRetry={reload} />
        </div>
      </div>

      {modalOpen && (
        <div className="modal d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(15, 23, 42, 0.5)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <form className="modal-content" onSubmit={handleSave}>
              <div className="modal-header">
                <h5 className="modal-title fw-bold">{editing ? `تعديل المندوب: ${editing.name}` : 'إضافة مندوب جديد'}</h5>
                <button type="button" className="btn-close" onClick={() => setModalOpen(false)} />
              </div>
              <div className="modal-body">
                <div className="mb-3">
                  <label className="form-label small fw-semibold">الاسم</label>
                  <input type="text" required className="form-control" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                </div>
                {!editing && (
                  <div className="mb-3">
                    <label className="form-label small fw-semibold">البريد الإلكتروني</label>
                    <input type="email" required className="form-control" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                  </div>
                )}
                <div className="row g-2 mb-3">
                  <div className="col-6">
                    <label className="form-label small fw-semibold">الهاتف المصري</label>
                    <input type="text" required className="form-control tabular-nums" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                  </div>
                  <div className="col-6">
                    <label className="form-label small fw-semibold">المحافظة</label>
                    <select className="form-select" value={form.governorate} onChange={(e) => setForm({ ...form, governorate: e.target.value })}>
                      {EGYPT_GOVERNORATES.map((g) => (<option key={g} value={g}>{g}</option>))}
                    </select>
                  </div>
                </div>
                <div className="mb-3">
                  <label className="form-label small fw-semibold">
                    {editing ? 'كلمة مرور جديدة (اتركها فارغة للإبقاء على الحالية)' : 'كلمة المرور (8 أحرف على الأقل)'}
                  </label>
                  <input
                    type="password"
                    required={!editing}
                    minLength={editing ? 0 : 8}
                    className="form-control"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                  />
                </div>
                {editing && (
                  <div className="mb-2">
                    <label className="form-label small fw-semibold">حالة الحساب</label>
                    <select className="form-select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                      <option value="active">نشط</option>
                      <option value="inactive">غير نشط</option>
                      <option value="suspended">موقوف</option>
                    </select>
                  </div>
                )}
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-light border" onClick={() => setModalOpen(false)}>إلغاء</button>
                <button type="submit" className="btn amana-btn-primary" disabled={saving}>{saving ? 'جاري الحفظ...' : 'حفظ'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
