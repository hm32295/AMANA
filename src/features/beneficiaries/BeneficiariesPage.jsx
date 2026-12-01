import React, { useState } from 'react';
import { toast } from 'react-toastify';
import { Plus, Edit2, Eye, ShieldCheck, UserPlus, UserMinus, AlertTriangle } from 'lucide-react';
import { beneficiariesApi } from '../../api/beneficiariesApi';
import { useApi } from '../../hooks/useApi';
import {
  ECONOMIC_STATUS_OPTIONS,
  EGYPT_GOVERNORATES,
  ELIGIBILITY_STATUSES,
  PRIMARY_CASE_TYPE_OPTIONS,
  SOCIAL_STATUS_OPTIONS,
} from '../../constants/amana';
import {
  extractApiError,
  formatArrayLabels,
  formatCaseType,
  formatDateAr,
  formatEconomicStatus,
  formatSocialStatus,
} from '../../utils/formatters';
import PageHeader from '../../components/PageHeader';
import DataTable from '../../components/DataTable';
import StatusBadge from '../../components/StatusBadge';

export default function BeneficiariesPage() {
  const [filters, setFilters] = useState({
    page: 1,
    limit: 20,
    q: '',
    eligibilityStatus: '',
    governorate: '',
    economicStatus: '',
    socialStatus: '',
    primaryCaseType: '',
  });
  const { data, loading, error, reload } = useApi(
    () =>
      beneficiariesApi.listAdmin({
        page: filters.page,
        limit: filters.limit,
        ...(filters.q ? { q: filters.q } : {}),
        ...(filters.eligibilityStatus ? { eligibilityStatus: filters.eligibilityStatus } : {}),
        ...(filters.governorate ? { governorate: filters.governorate } : {}),
        ...(filters.economicStatus ? { economicStatus: filters.economicStatus } : {}),
        ...(filters.socialStatus ? { socialStatus: filters.socialStatus } : {}),
        ...(filters.primaryCaseType ? { primaryCaseType: filters.primaryCaseType } : {}),
      }),
    [
      filters.page,
      filters.limit,
      filters.q,
      filters.eligibilityStatus,
      filters.governorate,
      filters.economicStatus,
      filters.socialStatus,
      filters.primaryCaseType,
    ]
  );

  const [createOpen, setCreateOpen] = useState(false);
  const [detailData, setDetailData] = useState(null);
  const [editTarget, setEditTarget] = useState(null);
  const [eligTarget, setEligTarget] = useState(null);
  const [saving, setSaving] = useState(false);

  const [createForm, setCreateForm] = useState({
    fullName: '',
    phone: '',
    alternativePhone: '',
    nationalId: '',
    governorate: 'القاهرة',
    cityDistrict: '',
    village: '',
    address: '',
    headName: '',
    membersCount: 1,
    economicStatus: 'POOR',
    socialStatus: 'MARRIED',
    primaryCaseType: 'OTHER',
    eligibilityStatus: 'APPROVED',
    caseDescription: '',
    adminPrivateNotes: '',
  });

  const [editForm, setEditForm] = useState({
    fullName: '',
    phone: '',
    alternativePhone: '',
    governorate: '',
    cityDistrict: '',
    village: '',
    address: '',
    economicStatus: 'POOR',
    socialStatus: 'OTHER',
    primaryCaseType: 'OTHER',
    adminPrivateNotes: '',
  });

  const [eligForm, setEligForm] = useState({ eligibilityStatus: 'APPROVED', decisionReason: '' });
  const [newMember, setNewMember] = useState({ fullName: '', relationship: 'ابن', ageOrBirthDate: '', gender: 'male' });

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await beneficiariesApi.createAdmin({
        ...createForm,
        membersCount: Number(createForm.membersCount || 1),
      });
      toast.success('تم تسجيل المستفيد والأسرة بنجاح');
      setCreateOpen(false);
      setCreateForm({
        fullName: '',
        phone: '',
        alternativePhone: '',
        nationalId: '',
        governorate: 'القاهرة',
        cityDistrict: '',
        village: '',
        address: '',
        headName: '',
        membersCount: 1,
        economicStatus: 'POOR',
        socialStatus: 'MARRIED',
        primaryCaseType: 'OTHER',
        eligibilityStatus: 'APPROVED',
        caseDescription: '',
        adminPrivateNotes: '',
      });
      reload();
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setSaving(false);
    }
  };

  const openDetails = async (row) => {
    try {
      const details = await beneficiariesApi.getDetailsAdmin(row.id);
      setDetailData(details);
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const openEdit = async (row) => {
    try {
      const details = await beneficiariesApi.getDetailsAdmin(row.id);
      setEditTarget(details);
      setEditForm({
        fullName: details.fullName || '',
        phone: details.phone || '',
        alternativePhone: details.alternativePhone || '',
        governorate: details.governorate || 'القاهرة',
        cityDistrict: details.cityDistrict || '',
        village: details.village || '',
        address: details.address || '',
        economicStatus: details.economicStatus || 'POOR',
        socialStatus: details.socialStatus || 'OTHER',
        primaryCaseType: details.primaryCaseType || 'OTHER',
        adminPrivateNotes: details.adminPrivateNotes || '',
      });
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!editTarget) return;
    setSaving(true);
    try {
      await beneficiariesApi.updateAdmin(editTarget.id, editForm);
      toast.success('تم تحديث بيانات المستفيد وتسجيل التعديلات في سجل المراجعة');
      setEditTarget(null);
      reload();
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleReviewEligibility = async (e) => {
    e.preventDefault();
    if (!eligTarget) return;
    setSaving(true);
    try {
      await beneficiariesApi.reviewEligibilityAdmin(eligTarget.id, eligForm);
      toast.success('تم تحديث حالة أهلية المستفيد');
      setEligTarget(null);
      reload();
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleAddMember = async (e) => {
    e.preventDefault();
    if (!detailData?.family?.id) return;
    setSaving(true);
    try {
      await beneficiariesApi.addFamilyMember(detailData.family.id, newMember);
      toast.success('تم إضافة فرد الأسرة');
      setNewMember({ fullName: '', relationship: 'ابن', ageOrBirthDate: '', gender: 'male' });
      const refreshed = await beneficiariesApi.getDetailsAdmin(detailData.id);
      setDetailData(refreshed);
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveMember = async (memberId) => {
    setSaving(true);
    try {
      await beneficiariesApi.removeFamilyMember(memberId, 'تحديث بيانات الأسرة إدارياً');
      toast.success('تم أرشفة سجل الفرد تاريخياً');
      const refreshed = await beneficiariesApi.getDetailsAdmin(detailData.id);
      setDetailData(refreshed);
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    { key: 'beneficiaryCode', label: 'الكود', render: (r) => <span className="tabular-nums small fw-semibold">{r.beneficiaryCode}</span> },
    { key: 'fullName', label: 'الاسم الكامل', render: (r) => <span className="fw-bold">{r.fullName}</span> },
    {
      key: 'maskedPhone',
      label: 'الهاتف',
      render: (r) => <span className="tabular-nums small">{r.maskedPhone || r.phoneMasked || '—'}</span>,
    },
    {
      key: 'family',
      label: 'الأسرة',
      render: (r) => (
        <span className="small">
          <span className="tabular-nums text-muted">{r.familyCode}</span>
          {r.familyHeadName || r.headName ? ` — ${r.familyHeadName || r.headName}` : ''}
        </span>
      ),
    },
    { key: 'location', label: 'المحافظة / المركز', render: (r) => `${r.governorate} - ${r.cityDistrict}` },
    {
      key: 'classification',
      label: 'التصنيف',
      render: (r) => (
        <div className="small">
          <div className="fw-semibold text-dark d-flex align-items-center gap-1">
            <span>{r.primaryCaseTypeLabelAr || formatCaseType(r.primaryCaseType)}</span>
            {r.needsClassificationReconciliation && (
              <AlertTriangle size={13} className="text-warning" title="يحتوي على تصنيفات تاريخية متعددة" />
            )}
          </div>
          <div className="text-muted">
            {r.economicStatusLabelAr || formatEconomicStatus(r.economicStatus)} •{' '}
            {r.socialStatusLabelAr || formatSocialStatus(r.socialStatus)}
          </div>
        </div>
      ),
    },
    {
      key: 'eligibilityStatus',
      label: 'الأهلية',
      render: (r) => <StatusBadge status={r.eligibilityStatus} group="eligibility" />,
    },
    {
      key: 'actions',
      label: 'إجراءات',
      render: (r) => (
        <div className="d-flex gap-1">
          <button type="button" className="btn btn-sm btn-outline-secondary" title="التفاصيل والأسرة" onClick={() => openDetails(r)}>
            <Eye size={14} />
          </button>
          <button type="button" className="btn btn-sm btn-outline-primary" title="تعديل" onClick={() => openEdit(r)}>
            <Edit2 size={14} />
          </button>
          <button
            type="button"
            className="btn btn-sm btn-outline-success"
            title="مراجعة الأهلية"
            onClick={() => {
              setEligTarget(r);
              setEligForm({ eligibilityStatus: r.eligibilityStatus, decisionReason: '' });
            }}
          >
            <ShieldCheck size={14} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="سجل المستفيدين والأسر"
        subtitle="إدارة ملفات المستفيدين، الأسر، الأفراد، والتصنيفات الموحدة مع البحث المتقدم"
        actions={
          <button type="button" className="btn amana-btn-primary" onClick={() => setCreateOpen(true)}>
            <Plus size={16} className="ms-1" />
            إضافة مستفيد وأسرة
          </button>
        }
      />

      <div className="amana-card mb-3">
        <div className="amana-card-body row g-2 align-items-end">
          <div className="col-12 col-md-4">
            <label className="form-label small text-muted mb-1">بحث شامل</label>
            <input
              type="text"
              className="form-control form-control-sm"
              placeholder="الاسم، كود المستفيد، الهاتف، كود الأسرة، رب الأسرة..."
              value={filters.q}
              onChange={(e) => setFilters({ ...filters, q: e.target.value, page: 1 })}
            />
          </div>
          <div className="col-6 col-md-2">
            <label className="form-label small text-muted mb-1">حالة الأهلية</label>
            <select
              className="form-select form-select-sm"
              value={filters.eligibilityStatus}
              onChange={(e) => setFilters({ ...filters, eligibilityStatus: e.target.value, page: 1 })}
            >
              <option value="">الكل</option>
              {ELIGIBILITY_STATUSES.map((s) => (
                <option key={s.key} value={s.key}>{s.labelAr}</option>
              ))}
            </select>
          </div>
          <div className="col-6 col-md-2">
            <label className="form-label small text-muted mb-1">المحافظة</label>
            <select
              className="form-select form-select-sm"
              value={filters.governorate}
              onChange={(e) => setFilters({ ...filters, governorate: e.target.value, page: 1 })}
            >
              <option value="">كل المحافظات</option>
              {EGYPT_GOVERNORATES.map((g) => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
          </div>
          <div className="col-6 col-md-2">
            <label className="form-label small text-muted mb-1">تصنيف الحالة</label>
            <select
              className="form-select form-select-sm"
              value={filters.primaryCaseType}
              onChange={(e) => setFilters({ ...filters, primaryCaseType: e.target.value, page: 1 })}
            >
              <option value="">الكل</option>
              {PRIMARY_CASE_TYPE_OPTIONS.map((c) => (
                <option key={c.key} value={c.key}>{c.labelAr}</option>
              ))}
            </select>
          </div>
          <div className="col-6 col-md-2">
            <label className="form-label small text-muted mb-1">الوضع الاقتصادي</label>
            <select
              className="form-select form-select-sm"
              value={filters.economicStatus}
              onChange={(e) => setFilters({ ...filters, economicStatus: e.target.value, page: 1 })}
            >
              <option value="">الكل</option>
              {ECONOMIC_STATUS_OPTIONS.map((c) => (
                <option key={c.key} value={c.key}>{c.labelAr}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="amana-card">
        <div className="amana-card-body p-0">
          <DataTable
            columns={columns}
            rows={data?.data || []}
            loading={loading}
            error={error}
            onRetry={reload}
            pagination={data?.pagination}
            onPageChange={(page) => setFilters({ ...filters, page })}
          />
        </div>
      </div>

      {/* Create Modal */}
      {createOpen && (
        <div className="modal d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(15, 23, 42, 0.5)' }}>
          <div className="modal-dialog modal-lg modal-dialog-scrollable">
            <form className="modal-content" onSubmit={handleCreate}>
              <div className="modal-header">
                <h5 className="modal-title fw-bold">تسجيل مستفيد وأسرة جديدة</h5>
                <button type="button" className="btn-close" onClick={() => setCreateOpen(false)} />
              </div>
              <div className="modal-body">
                <div className="row g-3">
                  <div className="col-md-6">
                    <label className="form-label small fw-semibold">الاسم الكامل</label>
                    <input type="text" required className="form-control" value={createForm.fullName} onChange={(e) => setCreateForm({ ...createForm, fullName: e.target.value })} />
                  </div>
                  <div className="col-md-3">
                    <label className="form-label small fw-semibold">الهاتف المصري</label>
                    <input type="text" required className="form-control tabular-nums" value={createForm.phone} onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value })} />
                  </div>
                  <div className="col-md-3">
                    <label className="form-label small fw-semibold">الرقم القومي (اختياري)</label>
                    <input type="text" className="form-control tabular-nums" value={createForm.nationalId} onChange={(e) => setCreateForm({ ...createForm, nationalId: e.target.value })} />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label small fw-semibold">المحافظة</label>
                    <select className="form-select" value={createForm.governorate} onChange={(e) => setCreateForm({ ...createForm, governorate: e.target.value })}>
                      {EGYPT_GOVERNORATES.map((g) => (
                        <option key={g} value={g}>{g}</option>
                      ))}
                    </select>
                  </div>
                  <div className="col-md-4">
                    <label className="form-label small fw-semibold">المدينة / المركز</label>
                    <input type="text" required className="form-control" value={createForm.cityDistrict} onChange={(e) => setCreateForm({ ...createForm, cityDistrict: e.target.value })} />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label small fw-semibold">القرية / المنطقة</label>
                    <input type="text" className="form-control" value={createForm.village} onChange={(e) => setCreateForm({ ...createForm, village: e.target.value })} />
                  </div>
                  <div className="col-md-8">
                    <label className="form-label small fw-semibold">العنوان التفصيلي</label>
                    <input type="text" required className="form-control" value={createForm.address} onChange={(e) => setCreateForm({ ...createForm, address: e.target.value })} />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label small fw-semibold">عدد أفراد الأسرة</label>
                    <input type="number" min="1" className="form-control tabular-nums" value={createForm.membersCount} onChange={(e) => setCreateForm({ ...createForm, membersCount: e.target.value })} />
                  </div>

                  <div className="col-md-4">
                    <label className="form-label small fw-semibold">الوضع الاقتصادي</label>
                    <select className="form-select" value={createForm.economicStatus} onChange={(e) => setCreateForm({ ...createForm, economicStatus: e.target.value })}>
                      {ECONOMIC_STATUS_OPTIONS.map((o) => (
                        <option key={o.key} value={o.key}>{o.labelAr}</option>
                      ))}
                    </select>
                  </div>
                  <div className="col-md-4">
                    <label className="form-label small fw-semibold">الحالة الاجتماعية</label>
                    <select className="form-select" value={createForm.socialStatus} onChange={(e) => setCreateForm({ ...createForm, socialStatus: e.target.value })}>
                      {SOCIAL_STATUS_OPTIONS.map((o) => (
                        <option key={o.key} value={o.key}>{o.labelAr}</option>
                      ))}
                    </select>
                  </div>
                  <div className="col-md-4">
                    <label className="form-label small fw-semibold">تصنيف الحالة الرئيسي</label>
                    <select className="form-select" value={createForm.primaryCaseType} onChange={(e) => setCreateForm({ ...createForm, primaryCaseType: e.target.value })}>
                      {PRIMARY_CASE_TYPE_OPTIONS.map((o) => (
                        <option key={o.key} value={o.key}>{o.labelAr}</option>
                      ))}
                    </select>
                  </div>

                  <div className="col-md-6">
                    <label className="form-label small fw-semibold">حالة الأهلية المبدئية</label>
                    <select className="form-select" value={createForm.eligibilityStatus} onChange={(e) => setCreateForm({ ...createForm, eligibilityStatus: e.target.value })}>
                      <option value="APPROVED">معتمد ومؤهل مباشرة</option>
                      <option value="PENDING_REVIEW">قيد المراجعة</option>
                    </select>
                  </div>
                  <div className="col-md-6">
                    <label className="form-label small fw-semibold">ملاحظات الإدارة السرية</label>
                    <input type="text" className="form-control" value={createForm.adminPrivateNotes} onChange={(e) => setCreateForm({ ...createForm, adminPrivateNotes: e.target.value })} />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-light border" onClick={() => setCreateOpen(false)}>إلغاء</button>
                <button type="submit" className="btn amana-btn-primary" disabled={saving}>{saving ? 'جاري الحفظ...' : 'حفظ المستفيد'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {editTarget && (
        <div className="modal d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(15, 23, 42, 0.5)' }}>
          <div className="modal-dialog modal-lg modal-dialog-scrollable">
            <form className="modal-content" onSubmit={handleUpdate}>
              <div className="modal-header">
                <h5 className="modal-title fw-bold">تعديل بيانات المستفيد: {editTarget.fullName}</h5>
                <button type="button" className="btn-close" onClick={() => setEditTarget(null)} />
              </div>
              <div className="modal-body">
                {editTarget.needsClassificationReconciliation && (
                  <div className="alert alert-warning small mb-3">
                    <strong>تنبيه توفيق تصنيف قديم:</strong> كان لهذا المستفيد تصنيفات تاريخية متعددة ({formatArrayLabels(editTarget.legacyConditionsLabels || editTarget.legacyConditions, '، ')}). سيتم اعتماد اختيارك المحدث أدناه مع حفظ التاريخ كاملاً.
                  </div>
                )}
                <div className="row g-3">
                  <div className="col-md-6">
                    <label className="form-label small fw-semibold">الاسم الكامل</label>
                    <input type="text" required className="form-control" value={editForm.fullName} onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })} />
                  </div>
                  <div className="col-md-3">
                    <label className="form-label small fw-semibold">الهاتف الأساسي</label>
                    <input type="text" required className="form-control tabular-nums" value={editForm.phone} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} />
                  </div>
                  <div className="col-md-3">
                    <label className="form-label small fw-semibold">هاتف بديل</label>
                    <input type="text" className="form-control tabular-nums" value={editForm.alternativePhone} onChange={(e) => setEditForm({ ...editForm, alternativePhone: e.target.value })} />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label small fw-semibold">المحافظة</label>
                    <select className="form-select" value={editForm.governorate} onChange={(e) => setEditForm({ ...editForm, governorate: e.target.value })}>
                      {EGYPT_GOVERNORATES.map((g) => (<option key={g} value={g}>{g}</option>))}
                    </select>
                  </div>
                  <div className="col-md-4">
                    <label className="form-label small fw-semibold">المدينة / المركز</label>
                    <input type="text" className="form-control" value={editForm.cityDistrict} onChange={(e) => setEditForm({ ...editForm, cityDistrict: e.target.value })} />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label small fw-semibold">القرية</label>
                    <input type="text" className="form-control" value={editForm.village} onChange={(e) => setEditForm({ ...editForm, village: e.target.value })} />
                  </div>
                  <div className="col-12">
                    <label className="form-label small fw-semibold">العنوان التفصيلي</label>
                    <input type="text" className="form-control" value={editForm.address} onChange={(e) => setEditForm({ ...editForm, address: e.target.value })} />
                  </div>

                  <div className="col-md-4">
                    <label className="form-label small fw-semibold">الوضع الاقتصادي</label>
                    <select className="form-select" value={editForm.economicStatus} onChange={(e) => setEditForm({ ...editForm, economicStatus: e.target.value })}>
                      {ECONOMIC_STATUS_OPTIONS.map((o) => (
                        <option key={o.key} value={o.key}>{o.labelAr}</option>
                      ))}
                    </select>
                  </div>
                  <div className="col-md-4">
                    <label className="form-label small fw-semibold">الحالة الاجتماعية</label>
                    <select className="form-select" value={editForm.socialStatus} onChange={(e) => setEditForm({ ...editForm, socialStatus: e.target.value })}>
                      {SOCIAL_STATUS_OPTIONS.map((o) => (
                        <option key={o.key} value={o.key}>{o.labelAr}</option>
                      ))}
                    </select>
                  </div>
                  <div className="col-md-4">
                    <label className="form-label small fw-semibold">تصنيف الحالة الرئيسي</label>
                    <select className="form-select" value={editForm.primaryCaseType} onChange={(e) => setEditForm({ ...editForm, primaryCaseType: e.target.value })}>
                      {PRIMARY_CASE_TYPE_OPTIONS.map((o) => (
                        <option key={o.key} value={o.key}>{o.labelAr}</option>
                      ))}
                    </select>
                  </div>

                  <div className="col-12">
                    <label className="form-label small fw-semibold">ملاحظات إدارية خاصة</label>
                    <textarea rows="2" className="form-control" value={editForm.adminPrivateNotes} onChange={(e) => setEditForm({ ...editForm, adminPrivateNotes: e.target.value })} />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-light border" onClick={() => setEditTarget(null)}>إلغاء</button>
                <button type="submit" className="btn amana-btn-primary" disabled={saving}>{saving ? 'جاري التحديث...' : 'حفظ التعديلات'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Eligibility Modal */}
      {eligTarget && (
        <div className="modal d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(15, 23, 42, 0.5)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <form className="modal-content" onSubmit={handleReviewEligibility}>
              <div className="modal-header">
                <h5 className="modal-title fw-bold">قرار الأهلية: {eligTarget.fullName}</h5>
                <button type="button" className="btn-close" onClick={() => setEligTarget(null)} />
              </div>
              <div className="modal-body">
                <div className="mb-3">
                  <label className="form-label small fw-semibold">الحالة الجديدة</label>
                  <select className="form-select" value={eligForm.eligibilityStatus} onChange={(e) => setEligForm({ ...eligForm, eligibilityStatus: e.target.value })}>
                    {ELIGIBILITY_STATUSES.map((s) => (<option key={s.key} value={s.key}>{s.labelAr}</option>))}
                  </select>
                </div>
                <div className="mb-2">
                  <label className="form-label small fw-semibold">سبب القرار / الملاحظات</label>
                  <textarea rows="2" className="form-control" value={eligForm.decisionReason} onChange={(e) => setEligForm({ ...eligForm, decisionReason: e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-light border" onClick={() => setEligTarget(null)}>إلغاء</button>
                <button type="submit" className="btn amana-btn-primary" disabled={saving}>اعتماد القرار</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Details & Family Members Modal */}
      {detailData && (
        <div className="modal d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(15, 23, 42, 0.5)' }}>
          <div className="modal-dialog modal-lg modal-dialog-scrollable">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title fw-bold">ملف المستفيد: {detailData.fullName} ({detailData.beneficiaryCode})</h5>
                <button type="button" className="btn-close" onClick={() => setDetailData(null)} />
              </div>
              <div className="modal-body">
                <div className="row g-2 small mb-3 pb-3 border-bottom">
                  <div className="col-md-4"><strong>الهاتف:</strong> <span className="tabular-nums">{detailData.phone}</span></div>
                  <div className="col-md-4"><strong>كود الأسرة:</strong> <span className="tabular-nums">{detailData.family?.familyCode}</span></div>
                  <div className="col-md-4"><strong>عدد الأفراد:</strong> {detailData.family?.membersCount}</div>
                  <div className="col-md-6"><strong>العنوان:</strong> {detailData.governorate} - {detailData.cityDistrict} - {detailData.address}</div>
                  <div className="col-md-6"><strong>الوضع الاقتصادي:</strong> {detailData.economicStatusLabelAr || formatEconomicStatus(detailData.economicStatus)}</div>
                  <div className="col-md-6"><strong>الحالة الاجتماعية:</strong> {detailData.socialStatusLabelAr || formatSocialStatus(detailData.socialStatus)}</div>
                  <div className="col-md-6"><strong>تصنيف الحالة الرئيسي:</strong> {detailData.primaryCaseTypeLabelAr || formatCaseType(detailData.primaryCaseType)}</div>
                  {Array.isArray(detailData.legacyConditionsLabels) && detailData.legacyConditionsLabels.length > 0 && (
                    <div className="col-12 text-muted">
                      <strong>التصنيفات التاريخية المحفوظة:</strong> {detailData.legacyConditionsLabels.join(' • ')}
                    </div>
                  )}
                </div>

                <h6 className="fw-bold mb-2">أفراد الأسرة (مع الحفظ التاريخي عند الإزالة)</h6>
                <div className="table-responsive mb-3">
                  <table className="table table-sm amana-table">
                    <thead>
                      <tr>
                        <th>الاسم</th>
                        <th>الصلة</th>
                        <th>العمر/الميلاد</th>
                        <th>الحالة</th>
                        <th>إجراء</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(detailData.familyMembers || []).map((m) => (
                        <tr key={m.id}>
                          <td>{m.fullName}</td>
                          <td>{m.relationship}</td>
                          <td className="tabular-nums">{m.ageOrBirthDate || '—'}</td>
                          <td>{m.memberStatus === 'active' ? 'نشط' : `مؤرشف (${formatDateAr(m.removedAt, false)})`}</td>
                          <td>
                            {m.memberStatus === 'active' && (
                              <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => handleRemoveMember(m.id)} disabled={saving}>
                                <UserMinus size={13} />
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                      {(detailData.familyMembers || []).length === 0 && (
                        <tr><td colSpan="5" className="text-center text-muted small">لا يوجد أفراد مضافون</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>

                <form onSubmit={handleAddMember} className="row g-2 align-items-end bg-light p-2 rounded border">
                  <div className="col-md-4">
                    <label className="form-label small mb-1">اسم الفرد</label>
                    <input type="text" required className="form-control form-control-sm" value={newMember.fullName} onChange={(e) => setNewMember({ ...newMember, fullName: e.target.value })} />
                  </div>
                  <div className="col-md-3">
                    <label className="form-label small mb-1">صلة القرابة</label>
                    <input type="text" required className="form-control form-control-sm" value={newMember.relationship} onChange={(e) => setNewMember({ ...newMember, relationship: e.target.value })} />
                  </div>
                  <div className="col-md-3">
                    <label className="form-label small mb-1">العمر / سنة الميلاد</label>
                    <input type="text" className="form-control form-control-sm tabular-nums" value={newMember.ageOrBirthDate} onChange={(e) => setNewMember({ ...newMember, ageOrBirthDate: e.target.value })} />
                  </div>
                  <div className="col-md-2">
                    <button type="submit" className="btn btn-sm amana-btn-secondary w-100" disabled={saving}>
                      <UserPlus size={14} className="ms-1" /> إضافة
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
