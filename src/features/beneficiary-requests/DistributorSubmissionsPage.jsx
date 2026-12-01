import React, { useState } from 'react';
import { toast } from 'react-toastify';
import { Plus, RefreshCw } from 'lucide-react';
import { beneficiariesApi } from '../../api/beneficiariesApi';
import { authApi } from '../../api/authApi';
import { useApi } from '../../hooks/useApi';
import {
  ECONOMIC_STATUS_OPTIONS,
  EGYPT_GOVERNORATES,
  PRIMARY_CASE_TYPE_OPTIONS,
  SOCIAL_STATUS_OPTIONS,
} from '../../constants/amana';
import {
  extractApiError,
  formatCaseType,
  formatDateAr,
  formatEconomicStatus,
  formatSocialStatus,
} from '../../utils/formatters';
import DataTable from '../../components/DataTable';
import StatusBadge from '../../components/StatusBadge';

export default function DistributorSubmissionsPage() {
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useApi(() => beneficiariesApi.listMyRequests({ page, limit: 20 }), [page]);
  const { data: settings } = useApi(() => authApi.getSettings(), []);

  const submissionPolicy = settings?.distributor_submission_policy || {
    allowDistributorSupportingDocs: true,
    requireNationalIdInDistributorSubmission: false,
  };

  const [modalOpen, setModalOpen] = useState(false);
  const [resubmitTarget, setResubmitTarget] = useState(null);
  const [saving, setSaving] = useState(false);
  const [files, setFiles] = useState([]);

  const initialForm = {
    requestType: 'ADD_NEW_BENEFICIARY',
    existingLookup: '',
    fullName: '',
    phone: '',
    alternativePhone: '',
    nationalId: '',
    governorate: 'القاهرة',
    cityDistrict: '',
    village: '',
    detailedAddress: '',
    familyHeadName: '',
    familySize: 1,
    economicStatus: 'POOR',
    socialStatus: 'MARRIED',
    primaryCaseType: 'OTHER',
    caseDescription: '',
    notes: '',
  };

  const [form, setForm] = useState(initialForm);

  const openNew = () => {
    setResubmitTarget(null);
    setForm(initialForm);
    setFiles([]);
    setModalOpen(true);
  };

  const openResubmit = (item) => {
    setResubmitTarget(item);
    setForm({
      requestType: item.requestType,
      existingLookup: item.targetBeneficiaryId || '',
      fullName: item.fullName || '',
      phone: '',
      alternativePhone: '',
      nationalId: '',
      governorate: item.governorate || 'القاهرة',
      cityDistrict: item.cityDistrict || '',
      village: item.village || '',
      detailedAddress: item.detailedAddress || '',
      familyHeadName: item.familyHeadName || '',
      familySize: item.familySize || 1,
      economicStatus: item.economicStatus || 'POOR',
      socialStatus: item.socialStatus || 'OTHER',
      primaryCaseType: item.primaryCaseType || 'OTHER',
      caseDescription: item.caseDescription || '',
      notes: item.notes || '',
    });
    setFiles([]);
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => {
        if (v !== '' && v !== null && v !== undefined) {
          fd.append(k, String(v));
        }
      });
      for (const file of files) {
        fd.append('documents', file);
      }

      if (resubmitTarget) {
        await beneficiariesApi.resubmitRequest(resubmitTarget.id, fd);
        toast.success('تم إعادة إرسال الطلب بعد التحديث للمراجعة الإدارية');
      } else {
        await beneficiariesApi.submitRequest(fd);
        toast.success('تم إرسال الطلب للمراجعة الإدارية بنجاح');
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
    { key: 'requestNumber', label: 'رقم الطلب', render: (r) => <span className="tabular-nums small fw-semibold">{r.requestNumber}</span> },
    { key: 'fullName', label: 'الاسم', render: (r) => <span className="fw-bold">{r.fullName}</span> },
    {
      key: 'classification',
      label: 'التصنيف',
      render: (r) => (
        <div className="small">
          <div className="fw-semibold text-dark">{r.primaryCaseTypeLabelAr || formatCaseType(r.primaryCaseType)}</div>
          <div className="text-muted">
            {r.economicStatusLabelAr || formatEconomicStatus(r.economicStatus)} •{' '}
            {r.socialStatusLabelAr || formatSocialStatus(r.socialStatus)}
          </div>
        </div>
      ),
    },
    { key: 'status', label: 'حالة الطلب', render: (r) => <StatusBadge status={r.status} group="request" /> },
    {
      key: 'feedback',
      label: 'ملاحظات الإدارة',
      render: (r) => (
        <span className="small text-muted">
          {r.requestedInformationMessage || r.requestedInfoNotes || r.rejectionReason || r.reviewNotes || '—'}
        </span>
      ),
    },
    { key: 'createdAt', label: 'تاريخ الإرسال', render: (r) => <span className="small text-muted">{formatDateAr(r.createdAt, false)}</span> },
    {
      key: 'actions',
      label: 'إجراء',
      render: (r) =>
        r.status === 'NEEDS_MORE_INFORMATION' ? (
          <button type="button" className="btn btn-sm btn-warning" onClick={() => openResubmit(r)}>
            <RefreshCw size={13} className="ms-1" /> استكمال وإعادة إرسال
          </button>
        ) : null,
    },
  ];

  return (
    <div className="d-flex flex-column gap-3">
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
        <div>
          <h1 className="h4 fw-bold mb-1">الأشخاص الذين أضفتهم</h1>
          <p className="small text-muted mb-0">
            تسجيل حالات مستفيدة جديدة أو إضافة حالة جديدة لمستفيد مسجل ومتابعة قرار الإدارة بشأنها
          </p>
        </div>
        <button type="button" className="btn amana-btn-primary" onClick={openNew}>
          <Plus size={16} className="ms-1" /> إضافة مستفيد / حالة جديدة
        </button>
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
            onPageChange={setPage}
          />
        </div>
      </div>

      {modalOpen && (
        <div className="modal d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(15, 23, 42, 0.55)' }}>
          <div className="modal-dialog modal-lg modal-dialog-scrollable">
            <form className="modal-content" onSubmit={handleSubmit}>
              <div className="modal-header">
                <h5 className="modal-title fw-bold">
                  {resubmitTarget ? `استكمال بيانات الطلب: ${resubmitTarget.requestNumber}` : 'إرسال طلب تسجيل مستفيد / حالة للمراجعة'}
                </h5>
                <button type="button" className="btn-close" onClick={() => setModalOpen(false)} />
              </div>
              <div className="modal-body">
                {(resubmitTarget?.requestedInformationMessage || resubmitTarget?.requestedInfoNotes) && (
                  <div className="alert alert-warning small">
                    <strong>رسالة الإدارة:</strong> {resubmitTarget.requestedInformationMessage || resubmitTarget.requestedInfoNotes}
                  </div>
                )}

                {!resubmitTarget && (
                  <div className="mb-3">
                    <label className="form-label small fw-semibold">نوع الطلب</label>
                    <select
                      className="form-select"
                      value={form.requestType}
                      onChange={(e) => setForm({ ...form, requestType: e.target.value })}
                    >
                      <option value="ADD_NEW_BENEFICIARY">إضافة مستفيد جديد للنظام</option>
                      <option value="ADD_CASE_FOR_EXISTING">إضافة حالة مساعدة جديدة لمستفيد مسجل مسبقاً</option>
                    </select>
                  </div>
                )}

                {!resubmitTarget && form.requestType === 'ADD_CASE_FOR_EXISTING' && (
                  <div className="mb-3">
                    <label className="form-label small fw-semibold">كود المستفيد المسجل أو رقم هاتفه</label>
                    <input
                      type="text"
                      required
                      placeholder="مثال: BEN-00001 أو 010xxxxxxxx"
                      className="form-control tabular-nums"
                      value={form.existingLookup}
                      onChange={(e) => setForm({ ...form, existingLookup: e.target.value })}
                    />
                  </div>
                )}

                <div className="row g-3">
                  <div className="col-md-6">
                    <label className="form-label small fw-semibold">الاسم الكامل</label>
                    <input
                      type="text"
                      required={form.requestType === 'ADD_NEW_BENEFICIARY'}
                      className="form-control"
                      value={form.fullName}
                      onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                    />
                  </div>
                  <div className="col-md-3">
                    <label className="form-label small fw-semibold">
                      رقم الهاتف المصري {resubmitTarget ? '(اختياري للتحديث)' : ''}
                    </label>
                    <input
                      type="text"
                      required={!resubmitTarget && form.requestType === 'ADD_NEW_BENEFICIARY'}
                      className="form-control tabular-nums"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    />
                  </div>
                  <div className="col-md-3">
                    <label className="form-label small fw-semibold">هاتف بديل (اختياري)</label>
                    <input type="text" className="form-control tabular-nums" value={form.alternativePhone} onChange={(e) => setForm({ ...form, alternativePhone: e.target.value })} />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label small fw-semibold">
                      الرقم القومي {submissionPolicy.requireNationalIdInDistributorSubmission && !resubmitTarget ? '(مطلوب)' : '(اختياري)'}
                    </label>
                    <input
                      type="text"
                      required={!resubmitTarget && submissionPolicy.requireNationalIdInDistributorSubmission && form.requestType === 'ADD_NEW_BENEFICIARY'}
                      className="form-control tabular-nums"
                      value={form.nationalId}
                      onChange={(e) => setForm({ ...form, nationalId: e.target.value })}
                    />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label small fw-semibold">المحافظة</label>
                    <select className="form-select" value={form.governorate} onChange={(e) => setForm({ ...form, governorate: e.target.value })}>
                      {EGYPT_GOVERNORATES.map((g) => (<option key={g} value={g}>{g}</option>))}
                    </select>
                  </div>
                  <div className="col-md-4">
                    <label className="form-label small fw-semibold">المدينة / المركز</label>
                    <input type="text" required={form.requestType === 'ADD_NEW_BENEFICIARY'} className="form-control" value={form.cityDistrict} onChange={(e) => setForm({ ...form, cityDistrict: e.target.value })} />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label small fw-semibold">القرية</label>
                    <input type="text" className="form-control" value={form.village} onChange={(e) => setForm({ ...form, village: e.target.value })} />
                  </div>
                  <div className="col-md-5">
                    <label className="form-label small fw-semibold">العنوان التفصيلي</label>
                    <input type="text" required={form.requestType === 'ADD_NEW_BENEFICIARY'} className="form-control" value={form.detailedAddress} onChange={(e) => setForm({ ...form, detailedAddress: e.target.value })} />
                  </div>
                  <div className="col-md-3">
                    <label className="form-label small fw-semibold">عدد أفراد الأسرة</label>
                    <input type="number" min="1" className="form-control tabular-nums" value={form.familySize} onChange={(e) => setForm({ ...form, familySize: e.target.value })} />
                  </div>

                  <div className="col-md-4">
                    <label className="form-label small fw-semibold">الوضع الاقتصادي</label>
                    <select className="form-select" value={form.economicStatus} onChange={(e) => setForm({ ...form, economicStatus: e.target.value })}>
                      {ECONOMIC_STATUS_OPTIONS.map((o) => (
                        <option key={o.key} value={o.key}>{o.labelAr}</option>
                      ))}
                    </select>
                  </div>
                  <div className="col-md-4">
                    <label className="form-label small fw-semibold">الحالة الاجتماعية</label>
                    <select className="form-select" value={form.socialStatus} onChange={(e) => setForm({ ...form, socialStatus: e.target.value })}>
                      {SOCIAL_STATUS_OPTIONS.map((o) => (
                        <option key={o.key} value={o.key}>{o.labelAr}</option>
                      ))}
                    </select>
                  </div>
                  <div className="col-md-4">
                    <label className="form-label small fw-semibold">تصنيف الحالة الرئيسي</label>
                    <select className="form-select" value={form.primaryCaseType} onChange={(e) => setForm({ ...form, primaryCaseType: e.target.value })}>
                      {PRIMARY_CASE_TYPE_OPTIONS.map((o) => (
                        <option key={o.key} value={o.key}>{o.labelAr}</option>
                      ))}
                    </select>
                  </div>

                  <div className="col-12">
                    <label className="form-label small fw-semibold">تفاصيل الحالة وملاحظات الميدان</label>
                    <textarea rows="2" className="form-control" value={form.caseDescription} onChange={(e) => setForm({ ...form, caseDescription: e.target.value })} />
                  </div>
                  {submissionPolicy.allowDistributorSupportingDocs && (
                    <div className="col-12">
                      <label className="form-label small fw-semibold">مستندات أو صور مؤيدة (اختياري - بحد أقصى 5 ملفات)</label>
                      <input type="file" multiple accept=".jpg,.jpeg,.png,.pdf" className="form-control" onChange={(e) => setFiles(Array.from(e.target.files || []))} />
                    </div>
                  )}
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-light border" onClick={() => setModalOpen(false)}>إلغاء</button>
                <button type="submit" className="btn amana-btn-primary" disabled={saving}>
                  {saving ? 'جاري الإرسال...' : 'إرسال للمراجعة الإدارية'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
