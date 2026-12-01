import React, { useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import { ArrowDownLeft } from 'lucide-react';
import { financeApi } from '../../api/financeApi';
import { useApi } from '../../hooks/useApi';
import {
  extractApiError,
  formatAssistanceValue,
  formatDateAr,
  formatEGP,
  formatNumber,
  getLedgerTypeLabel,
} from '../../utils/formatters';
import SummaryCard from '../../components/SummaryCard';
import DataTable from '../../components/DataTable';
import { LoadingState, ErrorState } from '../../components/FeedbackStates';

export default function DistributorCustodyPage() {
  const { data, loading, error, reload } = useApi(() => financeApi.getCustodyReconciliation(), []);
  const { data: types } = useApi(() => financeApi.listDonationTypes(false), []);

  const [returnOpen, setReturnOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [returnForm, setReturnForm] = useState({ assistanceType: 'zakat_al_mal', amount: '', quantity: '', notes: '' });

  const summary = data?.summary || {};
  const transactions = data?.transactions || [];

  const selectedTypeDoc = useMemo(
    () => (types || []).find((t) => t.key === returnForm.assistanceType) || { unitType: 'cash', unitLabelAr: 'ج.م' },
    [types, returnForm.assistanceType]
  );
  const isInKind = selectedTypeDoc.unitType === 'in_kind';

  const handleReturn = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await financeApi.returnCustody({
        assistanceType: returnForm.assistanceType,
        ...(isInKind ? { quantity: Number(returnForm.quantity), amount: 0 } : { amount: Number(returnForm.amount), quantity: 0 }),
        notes: returnForm.notes,
      });
      toast.success('تم تسجيل رد العهدة بنجاح');
      setReturnOpen(false);
      setReturnForm({ assistanceType: returnForm.assistanceType, amount: '', quantity: '', notes: '' });
      reload();
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="d-flex flex-column gap-3">
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
        <div>
          <h1 className="h4 fw-bold mb-1">العهدة المالية والعينية</h1>
          <p className="small text-muted mb-0">متابعة المبالغ والحصص المستلمة، المنصرفة، المرتجعة، والرصيد المتاح معك</p>
        </div>
        <button type="button" className="btn amana-btn-primary btn-sm" onClick={() => setReturnOpen(true)}>
          <ArrowDownLeft size={15} className="ms-1" /> رد عهدة متبقية
        </button>
      </div>

      {loading && <LoadingState />}
      {!loading && error && <ErrorState message={error} onRetry={reload} />}

      {!loading && !error && data && (
        <>
          <div className="row g-2">
            <div className="col-6 col-md-3">
              <SummaryCard
                label="العهدة المستلمة"
                value={formatEGP(summary.totalTransferred)}
                sub={(summary.totalTransferredQty || 0) > 0 ? `${formatNumber(summary.totalTransferredQty)} وحدة عينية` : undefined}
              />
            </div>
            <div className="col-6 col-md-3">
              <SummaryCard
                label="تم توزيعه"
                value={formatEGP(summary.netDisbursed)}
                sub={(summary.netDisbursedQty || 0) > 0 ? `${formatNumber(summary.netDisbursedQty)} وحدة عينية` : undefined}
                tone="success"
              />
            </div>
            <div className="col-6 col-md-3">
              <SummaryCard
                label="تم رده للإدارة"
                value={formatEGP(summary.totalReturned)}
                sub={(summary.totalReturnedQty || 0) > 0 ? `${formatNumber(summary.totalReturnedQty)} وحدة عينية` : undefined}
              />
            </div>
            <div className="col-6 col-md-3">
              <SummaryCard
                label="الرصيد المتبقي معك"
                value={formatEGP(summary.closingBalance)}
                sub={(summary.closingQuantity || 0) !== 0 ? `${formatNumber(summary.closingQuantity)} وحدة عينية` : undefined}
                tone="primary"
              />
            </div>
          </div>

          <div className="amana-card">
            <div className="amana-card-header">
              <h2 className="h6 fw-bold mb-0">حركات العهدة</h2>
            </div>
            <div className="amana-card-body p-0">
              <DataTable
                rows={transactions}
                columns={[
                  { key: 'reference', label: 'المرجع', render: (r) => <span className="tabular-nums small">{r.reference}</span> },
                  { key: 'type', label: 'الحركة', render: (r) => getLedgerTypeLabel(r.type) },
                  { key: 'assistanceType', label: 'النوع' },
                  {
                    key: 'value',
                    label: 'القيمة / الكمية',
                    render: (r) => (
                      <span className="tabular-nums fw-bold">
                        {formatAssistanceValue({
                          amount: r.amount,
                          quantity: r.quantity,
                          unitType: r.unitType,
                          unitLabel: r.unitLabel,
                        })}
                      </span>
                    ),
                  },
                  { key: 'createdAt', label: 'التاريخ', render: (r) => <span className="small text-muted">{formatDateAr(r.createdAt)}</span> },
                ]}
              />
            </div>
          </div>
        </>
      )}

      {returnOpen && (
        <div className="modal d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(15, 23, 42, 0.5)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <form className="modal-content" onSubmit={handleReturn}>
              <div className="modal-header">
                <h5 className="modal-title fw-bold">تسجيل رد عهدة للإدارة</h5>
                <button type="button" className="btn-close" onClick={() => setReturnOpen(false)} />
              </div>
              <div className="modal-body">
                <div className="mb-3">
                  <label className="form-label small fw-semibold">نوع المساعدة</label>
                  <select
                    required
                    className="form-select"
                    value={returnForm.assistanceType}
                    onChange={(e) => setReturnForm({ ...returnForm, assistanceType: e.target.value })}
                  >
                    {(types || []).map((t) => (
                      <option key={t.key} value={t.key}>
                        {t.nameAr} ({t.unitType === 'in_kind' ? t.unitLabelAr : 'نقدي'})
                      </option>
                    ))}
                  </select>
                </div>
                {isInKind ? (
                  <div className="mb-3">
                    <label className="form-label small fw-semibold">الكمية المردودة ({selectedTypeDoc.unitLabelAr})</label>
                    <input
                      type="number"
                      step="1"
                      min="1"
                      required
                      className="form-control tabular-nums"
                      value={returnForm.quantity}
                      onChange={(e) => setReturnForm({ ...returnForm, quantity: e.target.value })}
                    />
                  </div>
                ) : (
                  <div className="mb-3">
                    <label className="form-label small fw-semibold">المبلغ المردود (ج.م)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      required
                      className="form-control tabular-nums"
                      value={returnForm.amount}
                      onChange={(e) => setReturnForm({ ...returnForm, amount: e.target.value })}
                    />
                  </div>
                )}
                <div>
                  <label className="form-label small fw-semibold">ملاحظات</label>
                  <input
                    type="text"
                    className="form-control"
                    value={returnForm.notes}
                    onChange={(e) => setReturnForm({ ...returnForm, notes: e.target.value })}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-light border" onClick={() => setReturnOpen(false)}>
                  إلغاء
                </button>
                <button type="submit" className="btn amana-btn-primary" disabled={saving}>
                  {saving ? 'جاري التسجيل...' : 'تأكيد الرد'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
