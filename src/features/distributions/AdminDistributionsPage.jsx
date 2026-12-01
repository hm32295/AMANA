import React, { useState } from 'react';
import { toast } from 'react-toastify';
import { RotateCcw, CheckCircle2, XCircle } from 'lucide-react';
import { reportsApi } from '../../api/reportsApi';
import { financeApi } from '../../api/financeApi';
import { useApi } from '../../hooks/useApi';
import { DISBURSEMENT_STATUSES } from '../../constants/amana';
import { extractApiError, formatAssistanceValue, formatDateAr } from '../../utils/formatters';
import PageHeader from '../../components/PageHeader';
import DataTable from '../../components/DataTable';
import StatusBadge from '../../components/StatusBadge';

export default function AdminDistributionsPage() {
  const [filters, setFilters] = useState({ page: 1, limit: 20, status: '' });
  const { data, loading, error, reload } = useApi(
    () =>
      reportsApi.getDistributions({
        page: filters.page,
        limit: filters.limit,
        ...(filters.status ? { status: filters.status } : {}),
      }),
    [filters.page, filters.limit, filters.status]
  );
  const { data: attempts, loading: attemptsLoading, reload: reloadAttempts } = useApi(() => financeApi.listDeliveryAttempts(), []);

  const [actionModal, setActionModal] = useState(null); // { type: 'review' | 'reverse', row }
  const [reason, setReason] = useState('');
  const [decision, setDecision] = useState('APPROVE');
  const [busy, setBusy] = useState(false);

  const handleConfirmAction = async (e) => {
    e.preventDefault();
    if (!actionModal) return;
    setBusy(true);
    try {
      if (actionModal.type === 'review') {
        await financeApi.reviewUnverified(actionModal.row.id, {
          decision: decision.toLowerCase(),
          reason: reason.trim(),
        });
        toast.success(decision === 'APPROVE' ? 'تم اعتماد الصرف وإصدار الإيصال' : 'تم رفض عملية الصرف');
      } else {
        await financeApi.reverseDisbursement(actionModal.row.id, reason);
        toast.success('تم تنفيذ القيد العكسي بنجاح');
      }
      setActionModal(null);
      setReason('');
      reload();
      reloadAttempts();
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setBusy(false);
    }
  };

  const columns = [
    { key: 'reference', label: 'المرجع', render: (r) => <span className="tabular-nums small fw-semibold">{r.reference}</span> },
    { key: 'beneficiaryName', label: 'المستفيد', render: (r) => <span className="fw-bold">{r.beneficiaryName}</span> },
    { key: 'distributorName', label: 'المندوب' },
    { key: 'assignmentReference', label: 'مرجع التكليف', render: (r) => <span className="tabular-nums small text-muted">{r.assignmentReference || '—'}</span> },
    { key: 'assistanceTypeLabelAr', label: 'النوع' },
    {
      key: 'amount',
      label: 'القيمة / الكمية',
      render: (r) => (
        <span className="tabular-nums fw-bold text-primary">
          {formatAssistanceValue({ amount: r.amount, quantity: r.quantity, unitType: r.unitType, unitLabel: r.unitLabel })}
        </span>
      ),
    },
    { key: 'verificationMethod', label: 'التحقق', render: (r) => r.verificationMethod },
    { key: 'status', label: 'الحالة', render: (r) => <StatusBadge status={r.status} group="disbursement" /> },
    { key: 'date', label: 'التاريخ', render: (r) => <span className="small text-muted">{formatDateAr(r.date || r.createdAt)}</span> },
    {
      key: 'actions',
      label: 'إجراءات',
      render: (r) => (
        <div className="d-flex gap-1">
          {r.status === 'REQUIRES_APPROVAL' && (
            <button
              type="button"
              className="btn btn-sm btn-outline-success"
              onClick={() => {
                setActionModal({ type: 'review', row: r });
                setDecision('APPROVE');
                setReason('');
              }}
            >
              مراجعة واعتماد
            </button>
          )}
          {r.status === 'COMPLETED' && (
            <button
              type="button"
              className="btn btn-sm btn-outline-danger d-flex align-items-center gap-1"
              onClick={() => {
                setActionModal({ type: 'reverse', row: r });
                setReason('');
              }}
            >
              <RotateCcw size={13} /> قيد عكسي
            </button>
          )}
        </div>
      ),
    },
  ];

  const attemptColumns = [
    { key: 'beneficiary', label: 'المستفيد', render: (r) => r.beneficiaryId?.fullName || '—' },
    { key: 'distributor', label: 'المندوب', render: (r) => r.distributorId?.name || '—' },
    { key: 'attemptNumber', label: 'المحاولة', render: (r) => <span className="tabular-nums">#{r.attemptNumber || 1}</span> },
    {
      key: 'status',
      label: 'الحالة',
      render: (r) => (
        <StatusBadge
          customLabel={
            r.status === 'COMPLETED'
              ? 'مكتملة'
              : r.status === 'FAILED'
              ? 'متعذرة'
              : r.status === 'IN_PROGRESS'
              ? 'جارية'
              : r.status === 'SUPERSEDED'
              ? 'مستبدلة'
              : r.status
          }
          customTone={r.status === 'COMPLETED' ? 'success' : r.status === 'FAILED' ? 'danger' : r.status === 'SUPERSEDED' ? 'neutral' : 'info'}
        />
      ),
    },
    { key: 'failureReason', label: 'سبب التعذر / الملاحظة', render: (r) => r.failureReason || r.reason || '—' },
    { key: 'notes', label: 'ملاحظات', render: (r) => r.notes || '—' },
    { key: 'attemptedAt', label: 'تاريخ المحاولة', render: (r) => formatDateAr(r.attemptedAt) },
  ];

  return (
    <div>
      <PageHeader
        title="عمليات الصرف والاستثناءات ومحاولات التسليم"
        subtitle="مراجعة العمليات غير الموثقة إلكترونياً، تنفيذ القيود العكسية، ومتابعة محاولات التسليم المتعذرة"
      />

      <div className="amana-card mb-3">
        <div className="amana-card-body d-flex flex-wrap gap-2 align-items-center">
          <span className="small fw-semibold text-muted ms-2">الحالة:</span>
          <button
            type="button"
            className={`btn btn-sm ${filters.status === '' ? 'amana-btn-primary' : 'btn-outline-secondary'}`}
            onClick={() => setFilters({ ...filters, status: '', page: 1 })}
          >
            الكل
          </button>
          {DISBURSEMENT_STATUSES.map((s) => (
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

      <div className="amana-card mb-4">
        <div className="amana-card-body p-0">
          <DataTable
            columns={columns}
            rows={data?.items || []}
            loading={loading}
            error={error}
            onRetry={reload}
            pagination={data?.pagination}
            onPageChange={(page) => setFilters({ ...filters, page })}
          />
        </div>
      </div>

      <div className="amana-card">
        <div className="amana-card-header">
          <h2 className="h6 fw-bold mb-0">سجل محاولات التسليم المتعذرة (بدون خصم مالي)</h2>
        </div>
        <div className="amana-card-body p-0">
          <DataTable columns={attemptColumns} rows={attempts || []} loading={attemptsLoading} onRetry={reloadAttempts} />
        </div>
      </div>

      {actionModal && (
        <div className="modal d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(15, 23, 42, 0.5)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <form className="modal-content" onSubmit={handleConfirmAction}>
              <div className="modal-header">
                <h5 className="modal-title fw-bold">
                  {actionModal.type === 'review' ? 'مراجعة صرف استثنائي / بدون تحقق' : 'تنفيذ قيد عكسي لعملية مكتملة'}
                </h5>
                <button type="button" className="btn-close" onClick={() => setActionModal(null)} />
              </div>
              <div className="modal-body">
                <div className="small text-muted mb-3">
                  العملية: <strong className="tabular-nums">{actionModal.row.reference}</strong> — القيمة:{' '}
                  <strong className="tabular-nums">
                    {formatAssistanceValue({
                      amount: actionModal.row.amount,
                      quantity: actionModal.row.quantity,
                      unitType: actionModal.row.unitType,
                      unitLabel: actionModal.row.unitLabel,
                    })}
                  </strong>
                </div>

                {actionModal.type === 'review' && (
                  <div className="mb-3 d-flex gap-2">
                    <button
                      type="button"
                      className={`btn btn-sm flex-grow-1 ${decision === 'APPROVE' ? 'btn-success' : 'btn-outline-success'}`}
                      onClick={() => setDecision('APPROVE')}
                    >
                      <CheckCircle2 size={15} className="ms-1" /> اعتماد الصرف
                    </button>
                    <button
                      type="button"
                      className={`btn btn-sm flex-grow-1 ${decision === 'REJECT' ? 'btn-danger' : 'btn-outline-danger'}`}
                      onClick={() => setDecision('REJECT')}
                    >
                      <XCircle size={15} className="ms-1" /> رفض الصرف
                    </button>
                  </div>
                )}

                <div>
                  <label className="form-label small fw-semibold">
                    {actionModal.type === 'reverse' ? 'سبب تنفيذ القيد العكسي (مطلوب)' : 'ملاحظات القرار الإداري'}
                  </label>
                  <textarea
                    rows="3"
                    required={actionModal.type === 'reverse'}
                    className="form-control"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-light border" onClick={() => setActionModal(null)}>إلغاء</button>
                <button type="submit" className="btn amana-btn-primary" disabled={busy}>
                  {busy ? 'جاري التنفيذ...' : 'تأكيد'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
