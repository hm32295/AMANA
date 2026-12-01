import React, { useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import { ArrowDownLeft, ArrowUpRight, Sliders } from 'lucide-react';
import { financeApi } from '../../api/financeApi';
import { authApi } from '../../api/authApi';
import { useApi } from '../../hooks/useApi';
import {
  extractApiError,
  formatAssistanceValue,
  formatDateAr,
  formatEGP,
  formatNumber,
  getLedgerTypeLabel,
} from '../../utils/formatters';
import PageHeader from '../../components/PageHeader';
import DataTable from '../../components/DataTable';

export default function CustodyPage() {
  const [ledgerPage, setLedgerPage] = useState(1);
  const { data: reconciliation, loading, error, reload } = useApi(() => financeApi.getCustodyReconciliation(), []);
  const { data: ledgerRes, loading: ledgerLoading, reload: reloadLedger } = useApi(
    () => financeApi.listFinancialLedger({ page: ledgerPage, limit: 20 }),
    [ledgerPage]
  );
  const { data: distributors } = useApi(() => authApi.listDistributors(), []);
  const { data: types } = useApi(() => financeApi.listDonationTypes(false), []);

  const [txModal, setTxModal] = useState(null); // 'transfer' | 'return' | 'adjustment' | null
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    distributorId: '',
    assistanceType: 'zakat_al_mal',
    amount: '',
    quantity: '',
    reason: '',
    notes: '',
  });

  const selectedTypeDoc = useMemo(
    () => (types || []).find((t) => t.key === form.assistanceType) || { unitType: 'cash', unitLabelAr: 'ج.م' },
    [types, form.assistanceType]
  );
  const isSelectedInKind = selectedTypeDoc.unitType === 'in_kind';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        distributorId: form.distributorId,
        assistanceType: form.assistanceType,
        ...(isSelectedInKind
          ? { quantity: Number(form.quantity), amount: 0 }
          : { amount: Number(form.amount), quantity: 0 }),
        reason: form.reason,
        notes: form.notes,
      };
      if (txModal === 'transfer') {
        await financeApi.transferCustody(payload);
        toast.success('تم تسليم العهدة للمندوب بنجاح');
      } else if (txModal === 'return') {
        await financeApi.returnCustody(payload);
        toast.success('تم تسجيل رد العهدة بنجاح');
      } else if (txModal === 'adjustment') {
        await financeApi.recordAdjustment(payload);
        toast.success('تم تسجيل التسوية المعتمدة');
      }
      setTxModal(null);
      setForm({ distributorId: '', assistanceType: form.assistanceType, amount: '', quantity: '', reason: '', notes: '' });
      reload();
      reloadLedger();
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setSaving(false);
    }
  };

  const reconColumns = [
    { key: 'code', label: 'الكود', render: (r) => <span className="tabular-nums small">{r.distributorCode}</span> },
    { key: 'name', label: 'المندوب', render: (r) => <span className="fw-bold">{r.distributorName}</span> },
    {
      key: 'totalTransferred',
      label: 'المستلم عهدة',
      render: (r) => (
        <div className="tabular-nums">
          <div>{formatEGP(r.totalTransferred)}</div>
          {(r.totalTransferredQty || 0) > 0 && <div className="small text-muted">{formatNumber(r.totalTransferredQty)} وحدة</div>}
        </div>
      ),
    },
    {
      key: 'netDisbursed',
      label: 'صافي المنصرف',
      render: (r) => (
        <div className="tabular-nums text-success">
          <div>{formatEGP(r.netDisbursed)}</div>
          {(r.netDisbursedQty || 0) > 0 && <div className="small">{formatNumber(r.netDisbursedQty)} وحدة</div>}
        </div>
      ),
    },
    {
      key: 'totalReturned',
      label: 'المرتجع',
      render: (r) => (
        <div className="tabular-nums">
          <div>{formatEGP(r.totalReturned)}</div>
          {(r.totalReturnedQty || 0) > 0 && <div className="small text-muted">{formatNumber(r.totalReturnedQty)} وحدة</div>}
        </div>
      ),
    },
    { key: 'totalReversed', label: 'عكس القيود', render: (r) => <span className="tabular-nums">{formatEGP(r.totalReversed)}</span> },
    {
      key: 'closingBalance',
      label: 'الرصيد المتبقي بالعهدة',
      render: (r) => (
        <div className="tabular-nums fw-bold text-primary">
          <div>{formatEGP(r.closingBalance)}</div>
          {(r.closingQuantity || 0) !== 0 && <div className="small">{formatNumber(r.closingQuantity)} وحدة</div>}
        </div>
      ),
    },
  ];

  const ledgerColumns = [
    { key: 'reference', label: 'المرجع', render: (r) => <span className="tabular-nums small fw-semibold">{r.reference}</span> },
    { key: 'type', label: 'نوع القيد', render: (r) => <span className="fw-semibold">{getLedgerTypeLabel(r.type)}</span> },
    {
      key: 'amount',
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
    { key: 'assistanceType', label: 'التصنيف', render: (r) => r.assistanceType || '—' },
    { key: 'assignment', label: 'مرجع التكليف', render: (r) => <span className="tabular-nums small text-muted">{r.assignmentId?.reference || r.relatedReference || '—'}</span> },
    { key: 'distributor', label: 'المندوب', render: (r) => r.distributorId?.name || '—' },
    { key: 'beneficiary', label: 'المستفيد', render: (r) => r.beneficiaryId?.fullName || '—' },
    { key: 'createdAt', label: 'التاريخ', render: (r) => <span className="small text-muted">{formatDateAr(r.createdAt)}</span> },
  ];

  return (
    <div>
      <PageHeader
        title="إدارة العهد المالية والعينية والدفتر المالي"
        subtitle="تسليم العهد للمناديب، تسجيل المرتجعات، والمطابقة الآلية مع الدفتر المالي دون حملات"
        actions={
          <>
            <button type="button" className="btn amana-btn-primary btn-sm" onClick={() => setTxModal('transfer')}>
              <ArrowUpRight size={15} className="ms-1" /> تسليم عهدة لمندوب
            </button>
            <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => setTxModal('return')}>
              <ArrowDownLeft size={15} className="ms-1" /> تسجيل رد عهدة
            </button>
            <button type="button" className="btn btn-outline-dark btn-sm" onClick={() => setTxModal('adjustment')}>
              <Sliders size={15} className="ms-1" /> تسوية معتمدة
            </button>
          </>
        }
      />

      <div className="amana-card mb-4">
        <div className="amana-card-header">
          <h2 className="h6 fw-bold mb-0">مطابقة أرصدة العهد لدى المناديب</h2>
        </div>
        <div className="amana-card-body p-0">
          <DataTable columns={reconColumns} rows={reconciliation || []} loading={loading} error={error} onRetry={reload} />
        </div>
      </div>

      <div className="amana-card">
        <div className="amana-card-header">
          <h2 className="h6 fw-bold mb-0">سجل الدفتر المالي العام (Immutable Financial Ledger)</h2>
        </div>
        <div className="amana-card-body p-0">
          <DataTable
            columns={ledgerColumns}
            rows={ledgerRes?.data || []}
            loading={ledgerLoading}
            pagination={ledgerRes?.pagination}
            onPageChange={setLedgerPage}
          />
        </div>
      </div>

      {txModal && (
        <div className="modal d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(15, 23, 42, 0.5)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <form className="modal-content" onSubmit={handleSubmit}>
              <div className="modal-header">
                <h5 className="modal-title fw-bold">
                  {txModal === 'transfer'
                    ? 'تسليم عهدة لمندوب'
                    : txModal === 'return'
                      ? 'تسجيل رد عهدة'
                      : 'تسجيل تسوية معتمدة'}
                </h5>
                <button type="button" className="btn-close" onClick={() => setTxModal(null)} />
              </div>
              <div className="modal-body">
                <div className="mb-3">
                  <label className="form-label small fw-semibold">المندوب *</label>
                  <select
                    required
                    className="form-select"
                    value={form.distributorId}
                    onChange={(e) => setForm({ ...form, distributorId: e.target.value })}
                  >
                    <option value="">اختر المندوب...</option>
                    {(distributors || []).map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name} ({d.code})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="mb-3">
                  <label className="form-label small fw-semibold">تصنيف المساعدة *</label>
                  <select
                    required
                    className="form-select"
                    value={form.assistanceType}
                    onChange={(e) => setForm({ ...form, assistanceType: e.target.value })}
                  >
                    {(types || []).map((t) => (
                      <option key={t.key} value={t.key}>
                        {t.nameAr} ({t.unitType === 'in_kind' ? t.unitLabelAr : 'نقدي'})
                      </option>
                    ))}
                  </select>
                </div>
                {isSelectedInKind ? (
                  <div className="mb-3">
                    <label className="form-label small fw-semibold">الكمية ({selectedTypeDoc.unitLabelAr}) *</label>
                    <input
                      type="number"
                      step="1"
                      min={txModal === 'adjustment' ? undefined : '1'}
                      required
                      className="form-control tabular-nums"
                      value={form.quantity}
                      onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                    />
                  </div>
                ) : (
                  <div className="mb-3">
                    <label className="form-label small fw-semibold">المبلغ (ج.م) *</label>
                    <input
                      type="number"
                      step="0.01"
                      min={txModal === 'adjustment' ? undefined : '0.01'}
                      required
                      className="form-control tabular-nums"
                      value={form.amount}
                      onChange={(e) => setForm({ ...form, amount: e.target.value })}
                    />
                  </div>
                )}
                <div className="mb-3">
                  <label className="form-label small fw-semibold">السبب / البيان</label>
                  <input
                    type="text"
                    required={txModal === 'adjustment'}
                    className="form-control"
                    value={form.reason}
                    onChange={(e) => setForm({ ...form, reason: e.target.value })}
                  />
                </div>
                <div>
                  <label className="form-label small fw-semibold">ملاحظات إضافية</label>
                  <input
                    type="text"
                    className="form-control"
                    value={form.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-light border" onClick={() => setTxModal(null)}>
                  إلغاء
                </button>
                <button type="submit" className="btn amana-btn-primary" disabled={saving}>
                  {saving ? 'جاري التنفيذ...' : 'تأكيد القيد'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
