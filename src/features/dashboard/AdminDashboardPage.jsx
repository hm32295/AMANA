import React, { useState } from 'react';
import {
  Wallet,
  HeartHandshake,
  HandCoins,
  Scale,
  Users,
  CheckCircle2,
  AlertTriangle,
  Truck,
} from 'lucide-react';
import { reportsApi } from '../../api/reportsApi';
import { useApi } from '../../hooks/useApi';
import { formatAssistanceValue, formatEGP, formatNumber } from '../../utils/formatters';
import PageHeader from '../../components/PageHeader';
import SummaryCard from '../../components/SummaryCard';
import DateRangeFilter from '../../components/DateRangeFilter';
import StatusBadge from '../../components/StatusBadge';
import { ErrorState, LoadingState } from '../../components/FeedbackStates';

function BarBreakdown({ title, items, labelKey, valueKey = 'total' }) {
  const maxVal = Math.max(...items.map((i) => Number(i[valueKey] || 0)), 1);
  return (
    <div className="amana-card h-100">
      <div className="amana-card-header">
        <h2 className="h6 fw-bold mb-0">{title}</h2>
      </div>
      <div className="amana-card-body">
        {items.length === 0 ? (
          <div className="text-muted small py-3 text-center">لا توجد بيانات مسجلة في هذه الفترة</div>
        ) : (
          <div className="d-flex flex-column gap-3">
            {items.map((item, idx) => {
              const isInKind = item.unitType === 'in_kind';
              const val = Number((isInKind ? item.totalQty : item[valueKey]) || 0);
              const pct = Math.max(4, Math.round((val / maxVal) * 100));
              const display = isInKind
                ? `${formatNumber(item.totalQty || 0)} ${item.unitLabelAr || 'وحدة'}`
                : formatEGP(item[valueKey] || 0);
              return (
                <div key={idx}>
                  <div className="d-flex justify-content-between small mb-1">
                    <span className="fw-semibold text-dark">{item[labelKey]}</span>
                    <span className="tabular-nums fw-bold text-primary">{display}</span>
                  </div>
                  <div className="amana-bar-track">
                    <div className="amana-bar-fill" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default function AdminDashboardPage() {
  const [dates, setDates] = useState({ from: '', to: '' });
  const { data, loading, error, reload } = useApi(
    () =>
      reportsApi.getOverview({
        ...(dates.from ? { from: dates.from } : {}),
        ...(dates.to ? { to: dates.to } : {}),
      }),
    [dates.from, dates.to]
  );

  const fin = data?.financialSummary || {};
  const ops = data?.operationalSummary || {};
  const analytics = data?.analytics || {};
  const balances = data?.donationBalancesByType || [];

  return (
    <div>
      <PageHeader
        title="لوحة التحكم المالية والرقابية"
        subtitle="متابعة فورية لأرصدة التبرعات النقدية والعينية، الزكاة، الكفارات، العهد المالية، والتكليفات الجماعية"
        actions={
          <DateRangeFilter
            from={dates.from}
            to={dates.to}
            onChange={setDates}
            onReset={() => setDates({ from: '', to: '' })}
          />
        }
      />

      {loading && <LoadingState />}
      {!loading && error && <ErrorState message={error} onRetry={reload} />}

      {!loading && !error && data && (
        <>
          <div className="row g-3 mb-4">
            <div className="col-12 col-sm-6 col-xl-3">
              <SummaryCard
                label="إجمالي التبرعات النقدية المستلمة"
                value={formatEGP(fin.totalDonations)}
                sub={`الزكاة: ${formatEGP(fin.totalZakat)} | الكفارات: ${formatEGP(fin.totalKaffarah)}`}
                icon={HeartHandshake}
                tone="primary"
              />
            </div>
            <div className="col-12 col-sm-6 col-xl-3">
              <SummaryCard
                label="صافي المنصرف للمستفيدين"
                value={formatEGP(fin.netDistributed)}
                sub={`عمليات مكتملة: ${formatNumber(ops.completedDistributions)}`}
                icon={HandCoins}
                tone="success"
              />
            </div>
            <div className="col-12 col-sm-6 col-xl-3">
              <SummaryCard
                label="الرصيد المتبقي بعهدة المناديب"
                value={formatEGP(fin.heldByDistributors)}
                sub={`تم تسليمه: ${formatEGP(fin.totalCustodyTransferred)} | مرتجع: ${formatEGP(fin.totalReturned)}`}
                icon={Wallet}
                tone="warning"
              />
            </div>
            <div className="col-12 col-sm-6 col-xl-3">
              <SummaryCard
                label="المتاح للتخصيص / غير منفق"
                value={formatEGP(fin.availableForAllocation)}
                sub={`غير منفق كلياً: ${formatEGP(fin.remainingUnspentDonations)}`}
                icon={Scale}
                tone="info"
              />
            </div>
          </div>

          <div className="row g-3 mb-4">
            <div className="col-6 col-md-3">
              <SummaryCard
                label="المستفيدون المعتمدون"
                value={formatNumber(ops.approvedBeneficiaries)}
                sub={`بانتظار المراجعة: ${formatNumber(ops.pendingBeneficiaries)} | الأسر: ${formatNumber(ops.totalFamilies)}`}
                icon={Users}
                tone="primary"
              />
            </div>
            <div className="col-6 col-md-3">
              <SummaryCard
                label="المناديب والتكليفات النشطة"
                value={`${formatNumber(ops.activeDistributors)} / ${formatNumber(ops.activeAssignments || 0)}`}
                sub="مندوب نشط / تكليف جاري"
                icon={Truck}
                tone="info"
              />
            </div>
            <div className="col-6 col-md-3">
              <SummaryCard
                label="بانتظار موافقة الصرف"
                value={formatNumber(ops.awaitingApproval)}
                sub={`محاولات متعذرة: ${formatNumber(ops.failedDeliveryAttempts)}`}
                icon={AlertTriangle}
                tone="warning"
              />
            </div>
            <div className="col-6 col-md-3">
              <SummaryCard
                label="حالة المطابقة المحاسبية"
                value={fin.reconciliationBalanced ? 'متطابقة 100%' : 'يوجد فرق مطابقة'}
                sub="التبرعات = المنصرف + العهد + المتبقي"
                icon={CheckCircle2}
                tone={fin.reconciliationBalanced ? 'success' : 'danger'}
                mono={false}
              />
            </div>
          </div>

          {/* Authoritative Donation Balances by Type */}
          <div className="amana-card mb-4">
            <div className="amana-card-header d-flex justify-content-between align-items-center">
              <h2 className="h6 fw-bold mb-0">الأرصدة المعتمدة للتبرعات حسب النوع (نقدي وعيني)</h2>
              <span className="small text-muted">مصدر موحد للأرصدة المتاحة للتخصيص والتكليف</span>
            </div>
            <div className="amana-card-body p-0">
              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0 small">
                  <thead className="table-light">
                    <tr>
                      <th>نوع التبرع</th>
                      <th>الوحدة</th>
                      <th>إجمالي المستلم</th>
                      <th>إجمالي المخصص</th>
                      <th>المنصرف فعلياً</th>
                      <th>بعهدة المناديب</th>
                      <th>المتاح للتخصيص</th>
                      <th>الرصيد المتبقي الكلي</th>
                    </tr>
                  </thead>
                  <tbody>
                    {balances.length === 0 ? (
                      <tr>
                        <td colSpan="8" className="text-center text-muted py-4">
                          لا توجد أرصدة مسجلة حالياً
                        </td>
                      </tr>
                    ) : (
                      balances.map((b) => {
                        const fmt = (cashVal, qtyVal) =>
                          formatAssistanceValue({
                            amount: cashVal,
                            quantity: qtyVal,
                            unitType: b.unitType,
                            unitLabel: b.unitLabelAr,
                          });
                        return (
                          <tr key={b.assistanceType}>
                            <td className="fw-bold">{b.labelAr}</td>
                            <td>
                              <StatusBadge
                                customLabel={b.unitType === 'in_kind' ? `عيني (${b.unitLabelAr})` : 'نقدي (ج.م)'}
                                customTone={b.unitType === 'in_kind' ? 'info' : 'muted'}
                              />
                            </td>
                            <td className="tabular-nums fw-semibold">{fmt(b.totalReceived, b.totalReceivedQty)}</td>
                            <td className="tabular-nums">{fmt(b.totalAllocated, b.totalAllocatedQty)}</td>
                            <td className="tabular-nums text-success fw-semibold">
                              {fmt(b.totalActuallyDistributed, b.totalActuallyDistributedQty)}
                            </td>
                            <td className="tabular-nums text-warning fw-semibold">
                              {fmt(b.heldByDistributors, b.heldByDistributorsQty)}
                            </td>
                            <td className="tabular-nums text-primary fw-bold">
                              {fmt(b.availableToAllocate, b.availableToAllocateQty)}
                            </td>
                            <td className="tabular-nums fw-bold">{fmt(b.remainingBalance, b.remainingBalanceQty)}</td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div className="row g-3">
            <div className="col-12 col-lg-4">
              <BarBreakdown
                title="التبرعات حسب نوع المساعدة"
                items={analytics.donationsByType || []}
                labelKey="labelAr"
              />
            </div>
            <div className="col-12 col-lg-4">
              <BarBreakdown
                title="التوزيع الفعلي حسب نوع المساعدة"
                items={analytics.distributionByType || []}
                labelKey="labelAr"
              />
            </div>
            <div className="col-12 col-lg-4">
              <BarBreakdown
                title="التوزيع حسب المحافظة"
                items={analytics.distributionByGovernorate || []}
                labelKey="governorate"
              />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
