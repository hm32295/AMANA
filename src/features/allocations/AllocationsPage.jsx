import React, { useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import { Plus } from 'lucide-react';
import { financeApi } from '../../api/financeApi';
import { useApi } from '../../hooks/useApi';
import { extractApiError, formatAssistanceValue, formatDateAr } from '../../utils/formatters';
import PageHeader from '../../components/PageHeader';
import DataTable from '../../components/DataTable';
import BeneficiarySearchSelect from '../../components/BeneficiarySearchSelect';
import StatusBadge from '../../components/StatusBadge';

export default function AllocationsPage() {
  const { data: allocations, loading, error, reload } = useApi(() => financeApi.listAllocations(), []);
  const { data: balances, reload: reloadBalances } = useApi(() => financeApi.getDonationBalances(), []);
  const { data: types } = useApi(() => financeApi.listDonationTypes(false), []);

  const [modalOpen, setModalOpen] = useState(false);
  const [selectedBeneficiary, setSelectedBeneficiary] = useState(null);
  const [form, setForm] = useState({
    assistanceType: 'kaffarah',
    allocatedAmount: '',
    allocatedQuantity: '',
    notes: '',
  });
  const [saving, setSaving] = useState(false);

  const selectedBalance = useMemo(() => {
    const dt = (types || []).find((t) => t.key === form.assistanceType);
    const bal = (balances || []).find((b) => b.assistanceType === form.assistanceType);
    return {
      unitType: dt?.unitType || bal?.unitType || 'cash',
      unitLabelAr: dt?.unitLabelAr || bal?.unitLabelAr || 'ج.م',
      availableCash: bal?.availableToAllocate ?? 0,
      availableQty: bal?.availableToAllocateQty ?? 0,
    };
  }, [types, balances, form.assistanceType]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedBeneficiary) {
      toast.warning('يرجى البحث واختيار المستفيد أولاً');
      return;
    }
    setSaving(true);
    try {
      const isInKind = selectedBalance.unitType === 'in_kind';
      await financeApi.createAllocation({
        beneficiaryId: selectedBeneficiary.id,
        assistanceType: form.assistanceType,
        ...(isInKind
          ? { allocatedQuantity: Number(form.allocatedQuantity), allocatedAmount: 0 }
          : { allocatedAmount: Number(form.allocatedAmount), allocatedQuantity: 0 }),
        notes: form.notes,
      });
      toast.success('تم تخصيص المساعدة للمستفيد بنجاح');
      setModalOpen(false);
      setSelectedBeneficiary(null);
      setForm({ assistanceType: form.assistanceType, allocatedAmount: '', allocatedQuantity: '', notes: '' });
      reload();
      reloadBalances();
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    { key: 'reference', label: 'المرجع', render: (r) => <span className="tabular-nums fw-semibold">{r.reference}</span> },
    { key: 'beneficiary', label: 'المستفيد', render: (r) => <span className="fw-bold">{r.beneficiaryId?.fullName || '—'}</span> },
    { key: 'assistanceType', label: 'نوع المساعدة', render: (r) => r.assistanceTypeLabelAr || r.assistanceType },
    {
      key: 'allocatedAmount',
      label: 'المخصص',
      render: (r) => (
        <span className="tabular-nums fw-bold text-primary">
          {formatAssistanceValue({
            amount: r.allocatedAmount,
            quantity: r.allocatedQuantity,
            unitType: r.unitType,
            unitLabel: r.unitLabel,
          })}
        </span>
      ),
    },
    { key: 'assignment', label: 'مرجع التكليف', render: (r) => <span className="tabular-nums small text-muted">{r.assignmentId?.reference || '—'}</span> },
    { key: 'status', label: 'الحالة', render: (r) => <StatusBadge customLabel={r.status} customTone={r.status === 'COMPLETED' ? 'success' : 'info'} /> },
    { key: 'createdAt', label: 'التاريخ', render: (r) => <span className="small text-muted">{formatDateAr(r.createdAt, false)}</span> },
  ];

  return (
    <div>
      <PageHeader
        title="تخصيص المساعدات للمستفيدين"
        subtitle="تخصيص مبالغ مالية أو حصص عينية مباشرة من أرصدة التبرعات المتاحة للمستفيدين المعتمدين"
        actions={
          <button type="button" className="btn amana-btn-primary" onClick={() => setModalOpen(true)}>
            <Plus size={16} className="ms-1" /> تخصيص مساعدة جديدة
          </button>
        }
      />

      <div className="amana-card">
        <div className="amana-card-body p-0">
          <DataTable columns={columns} rows={allocations || []} loading={loading} error={error} onRetry={reload} />
        </div>
      </div>

      {modalOpen && (
        <div className="modal d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(15, 23, 42, 0.5)' }}>
          <div className="modal-dialog modal-lg modal-dialog-centered">
            <form className="modal-content" onSubmit={handleSubmit}>
              <div className="modal-header">
                <h5 className="modal-title fw-bold">تخصيص مساعدة لمستفيد معتمد</h5>
                <button type="button" className="btn-close" onClick={() => setModalOpen(false)} />
              </div>
              <div className="modal-body">
                <div className="mb-3">
                  <BeneficiarySearchSelect
                    onlyApproved
                    value={selectedBeneficiary}
                    onChange={setSelectedBeneficiary}
                    label="المستفيد المعتمد (بحث بالاسم أو الكود أو الهاتف أو الأسرة)"
                  />
                </div>
                <div className="row g-3">
                  <div className="col-md-6">
                    <label className="form-label small fw-semibold">نوع المساعدة والرصيد المتاح</label>
                    <select
                      required
                      className="form-select"
                      value={form.assistanceType}
                      onChange={(e) => setForm({ ...form, assistanceType: e.target.value })}
                    >
                      {(types || []).map((t) => {
                        const bal = (balances || []).find((b) => b.assistanceType === t.key);
                        const availText = formatAssistanceValue({
                          amount: bal?.availableToAllocate || 0,
                          quantity: bal?.availableToAllocateQty || 0,
                          unitType: t.unitType,
                          unitLabel: t.unitLabelAr,
                        });
                        return (
                          <option key={t.key} value={t.key}>
                            {t.nameAr} (متاح: {availText})
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  {selectedBalance.unitType === 'in_kind' ? (
                    <div className="col-md-6">
                      <label className="form-label small fw-semibold">
                        الكمية المخصصة ({selectedBalance.unitLabelAr}) *
                      </label>
                      <input
                        type="number"
                        step="1"
                        min="1"
                        required
                        className="form-control tabular-nums"
                        value={form.allocatedQuantity}
                        onChange={(e) => setForm({ ...form, allocatedQuantity: e.target.value })}
                      />
                    </div>
                  ) : (
                    <div className="col-md-6">
                      <label className="form-label small fw-semibold">المبلغ المخصص (ج.م) *</label>
                      <input
                        type="number"
                        step="0.01"
                        min="1"
                        required
                        className="form-control tabular-nums"
                        value={form.allocatedAmount}
                        onChange={(e) => setForm({ ...form, allocatedAmount: e.target.value })}
                      />
                    </div>
                  )}

                  <div className="col-12">
                    <label className="form-label small fw-semibold">ملاحظات التخصيص</label>
                    <input
                      type="text"
                      className="form-control"
                      value={form.notes}
                      onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-light border" onClick={() => setModalOpen(false)}>
                  إلغاء
                </button>
                <button type="submit" className="btn amana-btn-primary" disabled={saving}>
                  {saving ? 'جاري التخصيص...' : 'تأكيد التخصيص'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
