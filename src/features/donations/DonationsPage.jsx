import React, { useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import { Plus } from 'lucide-react';
import { financeApi } from '../../api/financeApi';
import { useApi } from '../../hooks/useApi';
import { PAYMENT_METHODS } from '../../constants/amana';
import {
  extractApiError,
  formatAssistanceValue,
  formatDateAr,
  getPaymentMethodLabel,
} from '../../utils/formatters';
import PageHeader from '../../components/PageHeader';
import DataTable from '../../components/DataTable';
import StatusBadge from '../../components/StatusBadge';

export default function DonationsPage() {
  const [filters, setFilters] = useState({ page: 1, limit: 20, donationTypeKey: '', from: '', to: '' });
  const { data: types } = useApi(() => financeApi.listDonationTypes(false), []);
  const { data: balances, reload: reloadBalances } = useApi(() => financeApi.getDonationBalances(), []);
  const { data, loading, error, reload } = useApi(
    () =>
      financeApi.listDonations({
        page: filters.page,
        limit: filters.limit,
        ...(filters.donationTypeKey ? { donationTypeKey: filters.donationTypeKey } : {}),
        ...(filters.from ? { from: filters.from } : {}),
        ...(filters.to ? { to: filters.to } : {}),
      }),
    [filters.page, filters.limit, filters.donationTypeKey, filters.from, filters.to]
  );

  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    donorType: 'individual',
    donorName: '',
    donorPhone: '',
    donorEmail: '',
    isAnonymous: false,
    donationTypeKey: 'zakat_al_mal',
    amount: '',
    quantity: '',
    paymentMethod: 'cash',
    donationDate: new Date().toISOString().slice(0, 10),
    isRestricted: true,
    intendedPurpose: '',
    notes: '',
  });

  const selectedTypeMeta = useMemo(
    () => (types || []).find((t) => t.key === form.donationTypeKey) || { unitType: 'cash', unitLabelAr: 'ج.م' },
    [types, form.donationTypeKey]
  );
  const isSelectedInKind = selectedTypeMeta.unitType === 'in_kind';

  const handleDonationTypeChange = (nextKey) => {
    const dt = (types || []).find((t) => t.key === nextKey);
    const inKind = dt?.unitType === 'in_kind';
    setForm((prev) => ({
      ...prev,
      donationTypeKey: nextKey,
      isRestricted: dt ? Boolean(dt.restrictedByDefault) : prev.isRestricted,
      paymentMethod: inKind ? 'in_kind_delivery' : prev.paymentMethod === 'in_kind_delivery' ? 'cash' : prev.paymentMethod,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        donorType: form.donorType,
        donorName: form.donorName,
        donorPhone: form.donorPhone,
        donorEmail: form.donorEmail,
        isAnonymous: form.isAnonymous,
        donationTypeKey: form.donationTypeKey,
        paymentMethod: isSelectedInKind ? 'in_kind_delivery' : form.paymentMethod,
        donationDate: form.donationDate,
        isRestricted: form.isRestricted,
        intendedPurpose: form.intendedPurpose,
        notes: form.notes,
        ...(isSelectedInKind
          ? { quantity: Number(form.quantity), amount: Number(form.amount || 0) }
          : { amount: Number(form.amount), quantity: 0 }),
      };

      await financeApi.createDonation(payload);
      toast.success('تم تسجيل التبرع في الدفتر المالي بنجاح');
      setModalOpen(false);
      setForm({
        ...form,
        donorName: '',
        donorPhone: '',
        donorEmail: '',
        amount: '',
        quantity: '',
        intendedPurpose: '',
        notes: '',
      });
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
    {
      key: 'donorName',
      label: 'المتبرع',
      render: (r) => (r.isAnonymous ? 'متبرع فاعل خير (سري)' : r.donorName || '—'),
    },
    {
      key: 'donationTypeLabelAr',
      label: 'نوع التبرع',
      render: (r) => (
        <div>
          <div className="fw-semibold">{r.donationTypeLabelAr || r.donationTypeKey}</div>
          {r.isRestricted && <span className="small text-muted">مقيد بالغرض</span>}
        </div>
      ),
    },
    {
      key: 'value',
      label: 'قيمة / كمية التبرع',
      render: (r) => (
        <span className="tabular-nums fw-bold text-primary">
          {formatAssistanceValue({
            amount: r.amount,
            quantity: r.quantity,
            unitType: r.unitType,
            unitLabel: r.unitLabel,
          })}
        </span>
      ),
    },
    {
      key: 'available',
      label: 'المتاح للتخصيص',
      render: (r) => (
        <span className="tabular-nums text-success fw-semibold">
          {formatAssistanceValue({
            amount: r.availableAmount ?? r.remainingUnfundedAmount ?? 0,
            quantity: r.availableQuantity ?? 0,
            unitType: r.unitType,
            unitLabel: r.unitLabel,
          })}
        </span>
      ),
    },
    { key: 'paymentMethod', label: 'الوسيلة', render: (r) => getPaymentMethodLabel(r.paymentMethod) },
    { key: 'donationDate', label: 'التاريخ', render: (r) => <span className="small text-muted">{formatDateAr(r.donationDate, false)}</span> },
    { key: 'status', label: 'الحالة', render: () => <StatusBadge customLabel="مقيد بالدفتر" customTone="success" /> },
  ];

  return (
    <div>
      <PageHeader
        title="سجل التبرعات والأرصدة (النقدية والعينية)"
        subtitle="توثيق كل تبرع وارد وربطه تلقائياً بالدفتر المالي وتتبع الرصيد المتاح للتخصيص والتكليف"
        actions={
          <button type="button" className="btn amana-btn-primary" onClick={() => setModalOpen(true)}>
            <Plus size={16} className="ms-1" />
            تسجيل تبرع جديد
          </button>
        }
      />

      {/* Live Authoritative Balances Summary Strip */}
      {Array.isArray(balances) && balances.length > 0 && (
        <div className="row g-2 mb-3">
          {balances
            .filter((b) => (b.totalReceived || 0) > 0 || (b.totalReceivedQty || 0) > 0)
            .map((b) => (
              <div key={b.assistanceType} className="col-6 col-md-4 col-xl-3">
                <div className="amana-card h-100">
                  <div className="amana-card-body py-2 px-3">
                    <div className="small text-muted fw-semibold">{b.labelAr}</div>
                    <div className="fw-bold text-primary tabular-nums">
                      متاح:{' '}
                      {formatAssistanceValue({
                        amount: b.availableToAllocate,
                        quantity: b.availableToAllocateQty,
                        unitType: b.unitType,
                        unitLabel: b.unitLabelAr,
                      })}
                    </div>
                    <div className="text-muted tabular-nums" style={{ fontSize: '0.75rem' }}>
                      من أصل:{' '}
                      {formatAssistanceValue({
                        amount: b.totalReceived,
                        quantity: b.totalReceivedQty,
                        unitType: b.unitType,
                        unitLabel: b.unitLabelAr,
                      })}
                    </div>
                  </div>
                </div>
              </div>
            ))}
        </div>
      )}

      <div className="amana-card mb-3">
        <div className="amana-card-body d-flex flex-wrap align-items-end gap-3">
          <div>
            <label className="form-label small text-muted mb-1">نوع التبرع</label>
            <select
              className="form-select form-select-sm"
              value={filters.donationTypeKey}
              onChange={(e) => setFilters({ ...filters, donationTypeKey: e.target.value, page: 1 })}
            >
              <option value="">كل الأنواع</option>
              {(types || []).map((t) => (
                <option key={t.key} value={t.key}>
                  {t.nameAr}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="form-label small text-muted mb-1">من</label>
            <input
              type="date"
              className="form-control form-control-sm"
              value={filters.from}
              onChange={(e) => setFilters({ ...filters, from: e.target.value, page: 1 })}
            />
          </div>
          <div>
            <label className="form-label small text-muted mb-1">إلى</label>
            <input
              type="date"
              className="form-control form-control-sm"
              value={filters.to}
              onChange={(e) => setFilters({ ...filters, to: e.target.value, page: 1 })}
            />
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

      {modalOpen && (
        <div className="modal d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(15, 23, 42, 0.5)' }}>
          <div className="modal-dialog modal-lg modal-dialog-centered">
            <form className="modal-content" onSubmit={handleSubmit}>
              <div className="modal-header">
                <h5 className="modal-title fw-bold">تسجيل تبرع جديد</h5>
                <button type="button" className="btn-close" onClick={() => setModalOpen(false)} />
              </div>
              <div className="modal-body">
                <div className="row g-3">
                  <div className="col-md-4">
                    <label className="form-label small fw-semibold">نوع المتبرع</label>
                    <select
                      className="form-select"
                      value={form.donorType}
                      onChange={(e) => setForm({ ...form, donorType: e.target.value })}
                    >
                      <option value="individual">فرد</option>
                      <option value="organization">مؤسسة / شركة</option>
                    </select>
                  </div>
                  <div className="col-md-5">
                    <label className="form-label small fw-semibold">اسم المتبرع</label>
                    <input
                      type="text"
                      className="form-control"
                      disabled={form.isAnonymous}
                      required={!form.isAnonymous}
                      value={form.donorName}
                      onChange={(e) => setForm({ ...form, donorName: e.target.value })}
                    />
                  </div>
                  <div className="col-md-3 d-flex align-items-end">
                    <div className="form-check mb-2">
                      <input
                        id="anon-donor"
                        type="checkbox"
                        className="form-check-input"
                        checked={form.isAnonymous}
                        onChange={(e) => setForm({ ...form, isAnonymous: e.target.checked })}
                      />
                      <label htmlFor="anon-donor" className="form-check-label small">
                        متبرع سري
                      </label>
                    </div>
                  </div>
                  <div className="col-md-4">
                    <label className="form-label small fw-semibold">هاتف المتبرع (اختياري)</label>
                    <input
                      type="text"
                      className="form-control tabular-nums"
                      value={form.donorPhone}
                      onChange={(e) => setForm({ ...form, donorPhone: e.target.value })}
                    />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label small fw-semibold">نوع التبرع</label>
                    <select
                      className="form-select"
                      value={form.donationTypeKey}
                      onChange={(e) => handleDonationTypeChange(e.target.value)}
                    >
                      {(types || []).map((t) => (
                        <option key={t.key} value={t.key}>
                          {t.nameAr} ({t.unitType === 'in_kind' ? t.unitLabelAr : 'نقدي'})
                        </option>
                      ))}
                    </select>
                  </div>

                  {isSelectedInKind ? (
                    <div className="col-md-4">
                      <label className="form-label small fw-semibold">
                        الكمية ({selectedTypeMeta.unitLabelAr || 'وحدة'}) *
                      </label>
                      <input
                        type="number"
                        step="1"
                        min="1"
                        required
                        className="form-control tabular-nums"
                        value={form.quantity}
                        onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                      />
                    </div>
                  ) : (
                    <div className="col-md-4">
                      <label className="form-label small fw-semibold">المبلغ (ج.م) *</label>
                      <input
                        type="number"
                        step="0.01"
                        min="1"
                        required
                        className="form-control tabular-nums"
                        value={form.amount}
                        onChange={(e) => setForm({ ...form, amount: e.target.value })}
                      />
                    </div>
                  )}

                  <div className="col-md-4">
                    <label className="form-label small fw-semibold">وسيلة الاستلام</label>
                    <select
                      className="form-select"
                      value={form.paymentMethod}
                      onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}
                    >
                      {PAYMENT_METHODS.map((pm) => (
                        <option key={pm.key} value={pm.key}>
                          {pm.labelAr}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="col-md-4">
                    <label className="form-label small fw-semibold">تاريخ التبرع</label>
                    <input
                      type="date"
                      required
                      className="form-control"
                      value={form.donationDate}
                      onChange={(e) => setForm({ ...form, donationDate: e.target.value })}
                    />
                  </div>
                  <div className="col-md-4 d-flex align-items-end">
                    <div className="form-check mb-2">
                      <input
                        id="restricted-don"
                        type="checkbox"
                        className="form-check-input"
                        checked={form.isRestricted}
                        onChange={(e) => setForm({ ...form, isRestricted: e.target.checked })}
                      />
                      <label htmlFor="restricted-don" className="form-check-label small">
                        تبرع مقيد بنفس المصرف
                      </label>
                    </div>
                  </div>
                  <div className="col-12">
                    <label className="form-label small fw-semibold">الغرض المخصص / ملاحظات</label>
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
                  {saving ? 'جاري التسجيل...' : 'تسجيل التبرع'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
