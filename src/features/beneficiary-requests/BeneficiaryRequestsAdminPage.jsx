import React, { useState } from 'react';
import { toast } from 'react-toastify';
import { CheckCircle, XCircle, HelpCircle, Eye, AlertTriangle, Save } from 'lucide-react';
import { beneficiariesApi } from '../../api/beneficiariesApi';
import { useApi } from '../../hooks/useApi';
import {
  ECONOMIC_STATUS_OPTIONS,
  EGYPT_GOVERNORATES,
  PRIMARY_CASE_TYPE_OPTIONS,
  REQUEST_STATUSES,
  SOCIAL_STATUS_OPTIONS,
} from '../../constants/amana';
import {
  extractApiError,
  formatArrayLabels,
  formatCaseType,
  formatDateAr,
  formatDisplayValue,
  formatEconomicStatus,
  formatSocialStatus,
} from '../../utils/formatters';
import PageHeader from '../../components/PageHeader';
import DataTable from '../../components/DataTable';
import StatusBadge from '../../components/StatusBadge';

export default function BeneficiaryRequestsAdminPage() {
  const [filters, setFilters] = useState({ page: 1, limit: 20, status: '' });
  const { data, loading, error, reload } = useApi(
    () =>
      beneficiariesApi.listAdminRequests({
        page: filters.page,
        limit: filters.limit,
        ...(filters.status ? { status: filters.status } : {}),
      }),
    [filters.page, filters.limit, filters.status]
  );

  const [selected, setSelected] = useState(null);
  const [reviewNotes, setReviewNotes] = useState('');
  const [editOverrides, setEditOverrides] = useState({
    fullName: '',
    phone: '',
    governorate: 'القاهرة',
    cityDistrict: '',
    detailedAddress: '',
    familySize: 1,
    economicStatus: 'POOR',
    socialStatus: 'OTHER',
    primaryCaseType: 'OTHER',
    caseDescription: '',
  });
  const [busy, setBusy] = useState(false);

  const inspectRequest = async (reqItem) => {
    try {
      const full = await beneficiariesApi.getAdminRequestById(reqItem.id);
      setSelected(full);
      setReviewNotes(full.reviewNotes || '');
      setEditOverrides({
        fullName: full.fullName || '',
        phone: full.phone || '',
        governorate: full.governorate || 'القاهرة',
        cityDistrict: full.cityDistrict || '',
        detailedAddress: full.detailedAddress || '',
        familySize: full.familySize || 1,
        economicStatus: full.economicStatus || 'POOR',
        socialStatus: full.socialStatus || 'OTHER',
        primaryCaseType: full.primaryCaseType || 'OTHER',
        caseDescription: full.caseDescription || '',
      });
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const handleSaveEdits = async () => {
    if (!selected) return;
    setBusy(true);
    try {
      const res = await beneficiariesApi.updateAdminRequest(selected.id, {
        ...editOverrides,
        familySize: Number(editOverrides.familySize || 1),
        reviewNotes,
      });
      toast.success(res.message || 'تم حفظ تعديلات الطلب بنجاح');
      if (res.data) {
        setSelected(res.data);
      }
      reload();
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleAction = async (actionFn, successMsg) => {
    if (!selected) return;
    setBusy(true);
    try {
      await actionFn();
      toast.success(successMsg);
      setSelected(null);
      reload();
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setBusy(false);
    }
  };

  const columns = [
    { key: 'requestNumber', label: 'رقم الطلب', render: (r) => <span className="tabular-nums fw-semibold">{r.requestNumber}</span> },
    {
      key: 'requestType',
      label: 'النوع',
      render: (r) => (r.requestType === 'ADD_CASE_FOR_EXISTING' ? 'حالة جديدة لمستفيد مسجل' : 'تسجيل مستفيد جديد'),
    },
    { key: 'fullName', label: 'اسم المستفيد', render: (r) => <span className="fw-bold">{r.fullName}</span> },
    {
      key: 'submittedBy',
      label: 'المندوب المرسل',
      render: (r) => (r.submittedBy?.name ? `${r.submittedBy.name} (${r.submittedBy.code})` : '—'),
    },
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
    {
      key: 'duplicates',
      label: 'تنبيه التشابه',
      render: (r) => {
        const dups = r.potentialDuplicates || r.possibleDuplicates || [];
        return dups.length > 0 ? (
          <span className="text-warning small fw-bold d-inline-flex align-items-center gap-1">
            <AlertTriangle size={14} /> {dups.length} تطابق محتمل
          </span>
        ) : (
          <span className="text-muted small">لا يوجد</span>
        );
      },
    },
    { key: 'status', label: 'الحالة', render: (r) => <StatusBadge status={r.status} group="request" /> },
    { key: 'createdAt', label: 'تاريخ الإرسال', render: (r) => <span className="small text-muted">{formatDateAr(r.createdAt, false)}</span> },
    {
      key: 'actions',
      label: 'مراجعة',
      render: (r) => (
        <button type="button" className="btn btn-sm btn-outline-primary d-flex align-items-center gap-1" onClick={() => inspectRequest(r)}>
          <Eye size={14} /> فحص
        </button>
      ),
    },
  ];

  const duplicatesList = selected ? selected.potentialDuplicates || selected.possibleDuplicates || [] : [];

  return (
    <div>
      <PageHeader
        title="طلبات تسجيل المستفيدين"
        subtitle="مراجعة وتعديل واعتماد أو رفض الطلبات المرسلة من المناديب قبل السماح بأي تخصيص أو صرف مالي"
      />

      <div className="amana-card mb-3">
        <div className="amana-card-body d-flex flex-wrap gap-2 align-items-center">
          <span className="small fw-semibold text-muted ms-2">تصفية حسب الحالة:</span>
          <button
            type="button"
            className={`btn btn-sm ${filters.status === '' ? 'amana-btn-primary' : 'btn-outline-secondary'}`}
            onClick={() => setFilters({ ...filters, status: '', page: 1 })}
          >
            الكل
          </button>
          {REQUEST_STATUSES.map((s) => (
            <button
              key={s.key}
              type="button"
              className={`btn btn-sm ${filters.status === s.key ? 'amana-btn-primary' : 'btn-outline-secondary'}`}
              onClick={() => setFilters({ ...filters, status: s.key, page: 1 })}
            >
              {s.labelAr}
            </button>
          ))}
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

      {selected && (
        <div className="modal d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(15, 23, 42, 0.55)' }}>
          <div className="modal-dialog modal-lg modal-dialog-scrollable">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title fw-bold">مراجعة الطلب: {selected.requestNumber}</h5>
                <button type="button" className="btn-close" onClick={() => setSelected(null)} />
              </div>
              <div className="modal-body">
                {duplicatesList.length > 0 && (
                  <div className="alert alert-warning small">
                    <strong className="d-block mb-1">تنبيه: تم رصد سجلات قد تتشابه مع هذا المستفيد:</strong>
                    <ul className="mb-0 ps-3">
                      {duplicatesList.map((d, idx) => (
                        <li key={idx}>
                          {d.fullName} — {d.beneficiaryCode} (
                          {Array.isArray(d.matchReasons) && d.matchReasons.length > 0
                            ? d.matchReasons.join('، ')
                            : formatDisplayValue(d.matchReason, 'تشابه محتمل')}
                          )
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="row g-2 small mb-3 bg-light p-3 rounded border">
                  <div className="col-md-6"><strong>الهاتف:</strong> <span className="tabular-nums">{selected.phone}</span></div>
                  <div className="col-md-6"><strong>الحالة الحالية:</strong> <StatusBadge status={selected.status} group="request" /></div>
                  <div className="col-md-6">
                    <strong>العنوان المبدئي:</strong> {selected.governorate} - {selected.cityDistrict} - {selected.detailedAddress}
                  </div>
                  <div className="col-md-6"><strong>ملاحظات المندوب:</strong> {selected.notes || '—'}</div>
                  {Array.isArray(selected.conditions) && selected.conditions.length > 0 && (
                    <div className="col-12">
                      <strong>الحالات المسجلة مسبقاً:</strong> {formatArrayLabels(selected.conditions, '، ')}
                    </div>
                  )}
                </div>

                <h6 className="fw-bold small mb-2">مراجعة وتعديل البيانات قبل الحفظ أو الاعتماد النهائي:</h6>
                <div className="row g-2 mb-3">
                  <div className="col-md-6">
                    <label className="form-label small">الاسم الكامل</label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      value={editOverrides.fullName}
                      onChange={(e) => setEditOverrides({ ...editOverrides, fullName: e.target.value })}
                    />
                  </div>
                  <div className="col-md-3">
                    <label className="form-label small">رقم الهاتف المصري</label>
                    <input
                      type="text"
                      className="form-control form-control-sm tabular-nums"
                      value={editOverrides.phone}
                      onChange={(e) => setEditOverrides({ ...editOverrides, phone: e.target.value })}
                    />
                  </div>
                  <div className="col-md-3">
                    <label className="form-label small">عدد أفراد الأسرة</label>
                    <input
                      type="number"
                      min="1"
                      className="form-control form-control-sm tabular-nums"
                      value={editOverrides.familySize}
                      onChange={(e) => setEditOverrides({ ...editOverrides, familySize: e.target.value })}
                    />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label small">المحافظة</label>
                    <select
                      className="form-select form-select-sm"
                      value={editOverrides.governorate}
                      onChange={(e) => setEditOverrides({ ...editOverrides, governorate: e.target.value })}
                    >
                      {EGYPT_GOVERNORATES.map((g) => (
                        <option key={g} value={g}>{g}</option>
                      ))}
                    </select>
                  </div>
                  <div className="col-md-4">
                    <label className="form-label small">المدينة / المركز</label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      value={editOverrides.cityDistrict}
                      onChange={(e) => setEditOverrides({ ...editOverrides, cityDistrict: e.target.value })}
                    />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label small">العنوان التفصيلي</label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      value={editOverrides.detailedAddress}
                      onChange={(e) => setEditOverrides({ ...editOverrides, detailedAddress: e.target.value })}
                    />
                  </div>

                  <div className="col-md-4">
                    <label className="form-label small fw-semibold">الوضع الاقتصادي</label>
                    <select
                      className="form-select form-select-sm"
                      value={editOverrides.economicStatus}
                      onChange={(e) => setEditOverrides({ ...editOverrides, economicStatus: e.target.value })}
                    >
                      {ECONOMIC_STATUS_OPTIONS.map((o) => (
                        <option key={o.key} value={o.key}>{o.labelAr}</option>
                      ))}
                    </select>
                  </div>
                  <div className="col-md-4">
                    <label className="form-label small fw-semibold">الحالة الاجتماعية</label>
                    <select
                      className="form-select form-select-sm"
                      value={editOverrides.socialStatus}
                      onChange={(e) => setEditOverrides({ ...editOverrides, socialStatus: e.target.value })}
                    >
                      {SOCIAL_STATUS_OPTIONS.map((o) => (
                        <option key={o.key} value={o.key}>{o.labelAr}</option>
                      ))}
                    </select>
                  </div>
                  <div className="col-md-4">
                    <label className="form-label small fw-semibold">تصنيف الحالة الرئيسي</label>
                    <select
                      className="form-select form-select-sm"
                      value={editOverrides.primaryCaseType}
                      onChange={(e) => setEditOverrides({ ...editOverrides, primaryCaseType: e.target.value })}
                    >
                      {PRIMARY_CASE_TYPE_OPTIONS.map((o) => (
                        <option key={o.key} value={o.key}>{o.labelAr}</option>
                      ))}
                    </select>
                  </div>
                  <div className="col-12">
                    <label className="form-label small">وصف الحالة</label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      value={editOverrides.caseDescription}
                      onChange={(e) => setEditOverrides({ ...editOverrides, caseDescription: e.target.value })}
                    />
                  </div>
                </div>

                <div className="mb-2">
                  <label className="form-label small fw-semibold">ملاحظات المراجعة الإدارية / سبب الرفض أو طلب الاستكمال</label>
                  <textarea rows="2" className="form-control" value={reviewNotes} onChange={(e) => setReviewNotes(e.target.value)} />
                </div>
              </div>

              <div className="modal-footer justify-content-between flex-wrap gap-2">
                <div className="d-flex gap-2 flex-wrap">
                  {selected.status === 'PENDING_REVIEW' && (
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-info"
                      disabled={busy}
                      onClick={() => handleAction(() => beneficiariesApi.markUnderReview(selected.id), 'تم وضع الطلب قيد المراجعة')}
                    >
                      قيد المراجعة
                    </button>
                  )}
                  {!['APPROVED', 'REJECTED'].includes(selected.status) && (
                    <>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-primary"
                        disabled={busy}
                        onClick={handleSaveEdits}
                      >
                        <Save size={14} className="ms-1" /> حفظ التعديلات
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-warning"
                        disabled={busy || !reviewNotes.trim()}
                        onClick={() =>
                          handleAction(
                            () => beneficiariesApi.requestMoreInfo(selected.id, { requestedInfoNotes: reviewNotes }),
                            'تم إرسال طلب استكمال البيانات للمندوب'
                          )
                        }
                      >
                        <HelpCircle size={14} className="ms-1" /> طلب استكمال بيانات
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-danger"
                        disabled={busy || !reviewNotes.trim()}
                        onClick={() =>
                          handleAction(
                            () => beneficiariesApi.rejectRequest(selected.id, { rejectionReason: reviewNotes }),
                            'تم رفض الطلب'
                          )
                        }
                      >
                        <XCircle size={14} className="ms-1" /> رفض
                      </button>
                    </>
                  )}
                </div>

                {!['APPROVED', 'REJECTED'].includes(selected.status) && (
                  <button
                    type="button"
                    className="btn btn-success"
                    disabled={busy}
                    onClick={() =>
                      handleAction(
                        () =>
                          beneficiariesApi.approveRequest(selected.id, {
                            ...editOverrides,
                            familySize: Number(editOverrides.familySize || 1),
                            reviewNotes,
                          }),
                        'تم اعتماد الطلب وإنشاء/تحديث ملف المستفيد بنجاح'
                      )
                    }
                  >
                    <CheckCircle size={16} className="ms-1" />
                    اعتماد نهائي وإدراج بالمنظومة
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
