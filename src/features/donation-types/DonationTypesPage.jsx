import React, { useState } from 'react';
import { toast } from 'react-toastify';
import { Plus, Trash2, Edit2 } from 'lucide-react';
import { financeApi } from '../../api/financeApi';
import { useApi } from '../../hooks/useApi';
import { UNIT_TYPES } from '../../constants/amana';
import { extractApiError } from '../../utils/formatters';
import PageHeader from '../../components/PageHeader';
import DataTable from '../../components/DataTable';
import StatusBadge from '../../components/StatusBadge';
import ConfirmationDialog from '../../components/ConfirmationDialog';

const EMPTY_FORM = {
  key: '',
  nameAr: '',
  nameEn: '',
  unitType: 'cash',
  unitLabelAr: 'ج.م',
  unitLabelEn: 'EGP',
  restrictedByDefault: true,
  sortOrder: 10,
  description: '',
};

export default function DonationTypesPage() {
  const { data: types, loading, error, reload } = useApi(() => financeApi.listDonationTypes(true), []);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    setForm({
      key: item.key,
      nameAr: item.nameAr,
      nameEn: item.nameEn || '',
      unitType: item.unitType || 'cash',
      unitLabelAr: item.unitLabelAr || (item.unitType === 'in_kind' ? 'كرتونة' : 'ج.م'),
      unitLabelEn: item.unitLabelEn || (item.unitType === 'in_kind' ? 'Package' : 'EGP'),
      restrictedByDefault: Boolean(item.restrictedByDefault),
      sortOrder: item.sortOrder || 10,
      description: item.description || '',
      isActive: item.isActive,
    });
    setModalOpen(true);
  };

  const handleUnitTypeChange = (nextUnit) => {
    setForm((prev) => ({
      ...prev,
      unitType: nextUnit,
      unitLabelAr: nextUnit === 'in_kind' ? (prev.unitLabelAr === 'ج.م' ? 'كرتونة' : prev.unitLabelAr) : 'ج.م',
      unitLabelEn: nextUnit === 'in_kind' ? (prev.unitLabelEn === 'EGP' ? 'Package' : prev.unitLabelEn) : 'EGP',
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await financeApi.updateDonationType(editing._id || editing.id, form);
        toast.success('تم تحديث نوع التبرع بنجاح');
      } else {
        await financeApi.createDonationType(form);
        toast.success('تم إضافة نوع التبرع بنجاح');
      }
      setModalOpen(false);
      reload();
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await financeApi.deleteDonationType(deleteTarget._id || deleteTarget.id);
      toast.success('تم حذف نوع التبرع');
      setDeleteTarget(null);
      reload();
    } catch (err) {
      toast.error(extractApiError(err));
      setDeleteTarget(null);
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    { key: 'key', label: 'المعرف', render: (r) => <span className="tabular-nums small text-muted">{r.key}</span> },
    { key: 'nameAr', label: 'الاسم بالعربية', render: (r) => <span className="fw-bold">{r.nameAr}</span> },
    {
      key: 'unitType',
      label: 'نوع القياس والوحدة',
      render: (r) => (
        <StatusBadge
          customLabel={r.unitType === 'in_kind' ? `عيني (${r.unitLabelAr || 'وحدة'})` : `نقدي (${r.unitLabelAr || 'ج.م'})`}
          customTone={r.unitType === 'in_kind' ? 'info' : 'muted'}
        />
      ),
    },
    {
      key: 'restrictedByDefault',
      label: 'تقييد المصرف',
      render: (r) => (r.restrictedByDefault ? 'مقيد بالمصرف الشرعي/المخصص' : 'عام / مرن'),
    },
    {
      key: 'isActive',
      label: 'الحالة',
      render: (r) => (
        <StatusBadge
          customLabel={r.isActive ? 'نشط' : 'غير نشط'}
          customTone={r.isActive ? 'success' : 'muted'}
        />
      ),
    },
    {
      key: 'actions',
      label: 'إجراءات',
      render: (r) => (
        <div className="d-flex gap-1">
          <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => openEdit(r)}>
            <Edit2 size={14} />
          </button>
          <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => setDeleteTarget(r)}>
            <Trash2 size={14} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="إدارة أنواع التبرعات والمساعدات"
        subtitle="تصنيف التبرعات النقدية والعينية (مثل كراتين رمضان) مع منع حذف أي تصنيف مرتبط بسجلات مالية قائمة"
        actions={
          <button type="button" className="btn amana-btn-primary" onClick={openCreate}>
            <Plus size={16} className="ms-1" />
            إضافة نوع جديد
          </button>
        }
      />

      <div className="amana-card">
        <div className="amana-card-body p-0">
          <DataTable columns={columns} rows={types || []} loading={loading} error={error} onRetry={reload} />
        </div>
      </div>

      {modalOpen && (
        <div className="modal d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(15, 23, 42, 0.5)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <form className="modal-content" onSubmit={handleSave}>
              <div className="modal-header">
                <h5 className="modal-title fw-bold">{editing ? 'تعديل نوع التبرع' : 'إضافة نوع تبرع جديد'}</h5>
                <button type="button" className="btn-close" onClick={() => setModalOpen(false)} />
              </div>
              <div className="modal-body">
                {!editing && (
                  <div className="mb-3">
                    <label className="form-label small fw-semibold">المعرف البرمجي (بالإنجليزية بدون مسافات)</label>
                    <input
                      type="text"
                      required
                      className="form-control tabular-nums"
                      placeholder="ramadan_food_packages"
                      value={form.key}
                      onChange={(e) => setForm({ ...form, key: e.target.value })}
                    />
                  </div>
                )}
                <div className="mb-3">
                  <label className="form-label small fw-semibold">الاسم بالعربية</label>
                  <input
                    type="text"
                    required
                    className="form-control"
                    value={form.nameAr}
                    onChange={(e) => setForm({ ...form, nameAr: e.target.value })}
                  />
                </div>
                <div className="mb-3">
                  <label className="form-label small fw-semibold">الاسم بالإنجليزية</label>
                  <input
                    type="text"
                    className="form-control"
                    value={form.nameEn}
                    onChange={(e) => setForm({ ...form, nameEn: e.target.value })}
                  />
                </div>

                <div className="row g-2 mb-3">
                  <div className="col-md-4">
                    <label className="form-label small fw-semibold">طبيعة المساعدة</label>
                    <select
                      className="form-select"
                      value={form.unitType}
                      disabled={Boolean(editing)}
                      onChange={(e) => handleUnitTypeChange(e.target.value)}
                    >
                      {UNIT_TYPES.map((u) => (
                        <option key={u.key} value={u.key}>
                          {u.labelAr}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="col-md-4">
                    <label className="form-label small fw-semibold">اسم الوحدة (عربي)</label>
                    <input
                      type="text"
                      required
                      className="form-control"
                      placeholder={form.unitType === 'in_kind' ? 'كرتونة' : 'ج.م'}
                      value={form.unitLabelAr}
                      onChange={(e) => setForm({ ...form, unitLabelAr: e.target.value })}
                    />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label small fw-semibold">اسم الوحدة (إنجليزي)</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder={form.unitType === 'in_kind' ? 'Package' : 'EGP'}
                      value={form.unitLabelEn}
                      onChange={(e) => setForm({ ...form, unitLabelEn: e.target.value })}
                    />
                  </div>
                </div>

                <div className="row g-2 mb-3">
                  <div className="col-6">
                    <label className="form-label small fw-semibold">الترتيب</label>
                    <input
                      type="number"
                      className="form-control tabular-nums"
                      value={form.sortOrder}
                      onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value) })}
                    />
                  </div>
                  <div className="col-6 d-flex align-items-end">
                    <div className="form-check">
                      <input
                        id="restricted-check"
                        type="checkbox"
                        className="form-check-input"
                        checked={form.restrictedByDefault}
                        onChange={(e) => setForm({ ...form, restrictedByDefault: e.target.checked })}
                      />
                      <label htmlFor="restricted-check" className="form-check-label small">
                        مقيد بنفس الغرض افتراضياً
                      </label>
                    </div>
                  </div>
                </div>
                {editing && (
                  <div className="form-check mb-2">
                    <input
                      id="active-check"
                      type="checkbox"
                      className="form-check-input"
                      checked={Boolean(form.isActive)}
                      onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                    />
                    <label htmlFor="active-check" className="form-check-label small">
                      نشط ومتاح للاستخدام
                    </label>
                  </div>
                )}
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-light border" onClick={() => setModalOpen(false)}>
                  إلغاء
                </button>
                <button type="submit" className="btn amana-btn-primary" disabled={saving}>
                  {saving ? 'جاري الحفظ...' : 'حفظ'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmationDialog
        open={Boolean(deleteTarget)}
        title="حذف نوع التبرع"
        message={`هل تريد حذف «${deleteTarget?.nameAr}»؟ سيتم رفض الحذف تلقائياً إذا كان مرتبطاً بأي تبرع أو تخصيص أو صرف سابق.`}
        confirmLabel="حذف"
        loading={saving}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
