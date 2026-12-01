import React, { useState } from 'react';
import { toast } from 'react-toastify';
import { FileSpreadsheet, FileText, Printer, GitBranch, Eye } from 'lucide-react';
import { reportsApi } from '../../api/reportsApi';
import { authApi } from '../../api/authApi';
import { financeApi } from '../../api/financeApi';
import { useApi } from '../../hooks/useApi';
import { DISBURSEMENT_STATUSES } from '../../constants/amana';
import {
  extractApiError,
  formatAssistanceValue,
  formatDateAr,
  formatEGP,
  formatNumber,
  triggerBlobDownload,
} from '../../utils/formatters';
import PageHeader from '../../components/PageHeader';
import DataTable from '../../components/DataTable';
import StatusBadge from '../../components/StatusBadge';
import SummaryCard from '../../components/SummaryCard';
import BeneficiarySearchSelect from '../../components/BeneficiarySearchSelect';

export default function ReportsPage() {
  const [activeTab, setActiveTab] = useState('detailed'); // 'detailed' | 'bulk' | 'distributors' | 'types' | 'beneficiary'
  const [filters, setFilters] = useState({
    page: 1,
    limit: 20,
    from: '',
    to: '',
    distributorId: '',
    assistanceType: '',
    status: '',
    q: '',
    sortBy: 'createdAt',
    sortOrder: 'desc',
  });

  const { data: distributors } = useApi(() => authApi.listDistributors(), []);
  const { data: types } = useApi(() => financeApi.listDonationTypes(false), []);

  const queryPayload = {
    page: filters.page,
    limit: filters.limit,
    sortBy: filters.sortBy,
    sortOrder: filters.sortOrder,
    ...(filters.from ? { from: filters.from } : {}),
    ...(filters.to ? { to: filters.to } : {}),
    ...(filters.distributorId ? { distributorId: filters.distributorId } : {}),
    ...(filters.assistanceType ? { assistanceType: filters.assistanceType } : {}),
    ...(filters.status ? { status: filters.status } : {}),
    ...(filters.q ? { q: filters.q } : {}),
  };

  const { data: detailedData, loading: detailedLoading, reload: reloadDetailed } = useApi(
    () => reportsApi.getDistributions(queryPayload),
    [JSON.stringify(queryPayload)]
  );

  const { data: bulkReports, loading: bulkLoading, reload: reloadBulk } = useApi(
    () =>
      reportsApi.getBulkAssignments({
        ...(filters.from ? { from: filters.from } : {}),
        ...(filters.to ? { to: filters.to } : {}),
        ...(filters.assistanceType ? { assistanceType: filters.assistanceType } : {}),
        ...(filters.distributorId ? { distributorId: filters.distributorId } : {}),
      }),
    [filters.from, filters.to, filters.assistanceType, filters.distributorId]
  );

  const { data: distSummary, loading: distSummaryLoading } = useApi(
    () =>
      reportsApi.getDistributorsSummary({
        ...(filters.from ? { from: filters.from } : {}),
        ...(filters.to ? { to: filters.to } : {}),
      }),
    [filters.from, filters.to]
  );

  const [selectedDistReportId, setSelectedDistReportId] = useState('');
  const { data: singleDistReport, loading: singleDistLoading } = useApi(
    () =>
      selectedDistReportId
        ? reportsApi.getSingleDistributor(selectedDistReportId, {
            ...(filters.from ? { from: filters.from } : {}),
            ...(filters.to ? { to: filters.to } : {}),
          })
        : Promise.resolve(null),
    [selectedDistReportId, filters.from, filters.to]
  );

  const [selectedTypeKey, setSelectedTypeKey] = useState('zakat_al_mal');
  const { data: typeReport, loading: typeReportLoading } = useApi(
    () =>
      selectedTypeKey
        ? reportsApi.getAssistanceTypeReport(selectedTypeKey, {
            ...(filters.from ? { from: filters.from } : {}),
            ...(filters.to ? { to: filters.to } : {}),
          })
        : Promise.resolve(null),
    [selectedTypeKey, filters.from, filters.to]
  );

  const [selectedBeneficiary, setSelectedBeneficiary] = useState(null);
  const { data: benHistory, loading: benHistoryLoading } = useApi(
    () =>
      selectedBeneficiary
        ? reportsApi.getBeneficiaryHistory(selectedBeneficiary.id, {
            ...(filters.from ? { from: filters.from } : {}),
            ...(filters.to ? { to: filters.to } : {}),
          })
        : Promise.resolve(null),
    [selectedBeneficiary?.id, filters.from, filters.to]
  );

  const [traceData, setTraceData] = useState(null);
  const [bulkDetailModal, setBulkDetailModal] = useState(null);
  const [exporting, setExporting] = useState(false);

  const handleExport = async (kind) => {
    setExporting(true);
    try {
      if (kind === 'excel') {
        const blob = await reportsApi.exportExcel(queryPayload);
        triggerBlobDownload(blob, 'amana-distributions-report.xlsx');
      } else {
        const blob = await reportsApi.exportPdf(queryPayload);
        triggerBlobDownload(blob, 'amana-distributions-report.pdf');
      }
      toast.success('تم تصدير التقرير بنجاح');
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setExporting(false);
    }
  };

  const openTrace = async (disbursementId) => {
    try {
      const res = await reportsApi.getTraceability(disbursementId);
      setTraceData(res);
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const openBulkDetails = async (assignmentId) => {
    try {
      const details = await financeApi.getAssignmentDetails(assignmentId);
      setBulkDetailModal(details);
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const detailedColumns = [
    { key: 'reference', label: 'المرجع', render: (r) => <span className="tabular-nums small fw-semibold">{r.reference}</span> },
    { key: 'beneficiaryName', label: 'المستفيد', render: (r) => <span className="fw-bold">{r.beneficiaryName}</span> },
    { key: 'distributorName', label: 'المندوب' },
    { key: 'assignmentReference', label: 'مرجع التكليف', render: (r) => <span className="tabular-nums small text-muted">{r.assignmentReference || '—'}</span> },
    { key: 'assistanceTypeLabelAr', label: 'نوع المساعدة' },
    {
      key: 'amount',
      label: 'القيمة / الكمية',
      render: (r) => (
        <span className="tabular-nums fw-bold text-primary">
          {formatAssistanceValue({ amount: r.amount, quantity: r.quantity, unitType: r.unitType, unitLabel: r.unitLabel })}
        </span>
      ),
    },
    { key: 'status', label: 'الحالة', render: (r) => <StatusBadge status={r.status} group="disbursement" /> },
    { key: 'date', label: 'التاريخ', render: (r) => <span className="small text-muted">{formatDateAr(r.date || r.createdAt, false)}</span> },
    {
      key: 'trace',
      label: 'تتبع المصدر',
      render: (r) => (
        <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => openTrace(r.id)}>
          <GitBranch size={13} className="ms-1" /> المسار المالي
        </button>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="التقارير المتقدمة وتتبع المسار المالي"
        subtitle="تقارير التكليفات الجماعية، المناديب، المساعدات النقدية والعينية، سجل المستفيد، والتصدير إلى Excel و PDF"
        actions={
          <>
            <button type="button" className="btn btn-outline-success btn-sm" disabled={exporting} onClick={() => handleExport('excel')}>
              <FileSpreadsheet size={15} className="ms-1" /> تصدير Excel
            </button>
            <button type="button" className="btn btn-outline-danger btn-sm" disabled={exporting} onClick={() => handleExport('pdf')}>
              <FileText size={15} className="ms-1" /> تصدير PDF
            </button>
            <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => window.print()}>
              <Printer size={15} className="ms-1" /> طباعة
            </button>
          </>
        }
      />

      <ul className="nav nav-tabs mb-3 no-print">
        <li className="nav-item">
          <button type="button" className={`nav-link ${activeTab === 'detailed' ? 'active fw-bold' : ''}`} onClick={() => setActiveTab('detailed')}>
            التقارير التفصيلية والفلترة المركبة
          </button>
        </li>
        <li className="nav-item">
          <button type="button" className={`nav-link ${activeTab === 'bulk' ? 'active fw-bold' : ''}`} onClick={() => setActiveTab('bulk')}>
            تقارير التكليفات الجماعية
          </button>
        </li>
        <li className="nav-item">
          <button type="button" className={`nav-link ${activeTab === 'distributors' ? 'active fw-bold' : ''}`} onClick={() => setActiveTab('distributors')}>
            تقارير المناديب والعهد
          </button>
        </li>
        <li className="nav-item">
          <button type="button" className={`nav-link ${activeTab === 'types' ? 'active fw-bold' : ''}`} onClick={() => setActiveTab('types')}>
            تقارير أنواع المساعدات
          </button>
        </li>
        <li className="nav-item">
          <button type="button" className={`nav-link ${activeTab === 'beneficiary' ? 'active fw-bold' : ''}`} onClick={() => setActiveTab('beneficiary')}>
            سجل مساعدات المستفيد
          </button>
        </li>
      </ul>

      {/* Shared Date & Entity Filters */}
      <div className="amana-card mb-3 no-print">
        <div className="amana-card-body row g-2 align-items-end">
          <div className="col-6 col-md-2">
            <label className="form-label small text-muted mb-1">من تاريخ</label>
            <input type="date" className="form-control form-control-sm" value={filters.from} onChange={(e) => setFilters({ ...filters, from: e.target.value, page: 1 })} />
          </div>
          <div className="col-6 col-md-2">
            <label className="form-label small text-muted mb-1">إلى تاريخ</label>
            <input type="date" className="form-control form-control-sm" value={filters.to} onChange={(e) => setFilters({ ...filters, to: e.target.value, page: 1 })} />
          </div>

          {(activeTab === 'detailed' || activeTab === 'bulk') && (
            <>
              <div className="col-6 col-md-3">
                <label className="form-label small text-muted mb-1">المندوب</label>
                <select className="form-select form-select-sm" value={filters.distributorId} onChange={(e) => setFilters({ ...filters, distributorId: e.target.value, page: 1 })}>
                  <option value="">كل المناديب</option>
                  {(distributors || []).map((d) => (
                    <option key={d.id} value={d.id}>{d.name}</option>
                  ))}
                </select>
              </div>
              <div className="col-6 col-md-3">
                <label className="form-label small text-muted mb-1">نوع المساعدة</label>
                <select className="form-select form-select-sm" value={filters.assistanceType} onChange={(e) => setFilters({ ...filters, assistanceType: e.target.value, page: 1 })}>
                  <option value="">كل الأنواع</option>
                  {(types || []).map((t) => (
                    <option key={t.key} value={t.key}>{t.nameAr}</option>
                  ))}
                </select>
              </div>
            </>
          )}

          {activeTab === 'detailed' && (
            <div className="col-6 col-md-2">
              <label className="form-label small text-muted mb-1">الحالة</label>
              <select className="form-select form-select-sm" value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value, page: 1 })}>
                <option value="">الكل</option>
                {DISBURSEMENT_STATUSES.map((s) => (
                  <option key={s.key} value={s.key}>{s.labelAr}</option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      {activeTab === 'detailed' && (
        <>
          {detailedData?.totals && (
            <div className="row g-3 mb-3">
              <div className="col-6 col-md-3">
                <SummaryCard label="إجمالي العمليات المطابقة" value={formatNumber(detailedData.totals.totalMatchingCount)} />
              </div>
              <div className="col-6 col-md-3">
                <SummaryCard label="المنصرف النقدي المعتمد" value={formatEGP(detailedData.totals.totalDeliveredAmount)} tone="success" />
              </div>
              <div className="col-6 col-md-3">
                <SummaryCard label="المساعدات العينية الموزعة" value={`${formatNumber(detailedData.totals.totalDeliveredQuantity || 0)} وحدة`} tone="info" />
              </div>
              <div className="col-6 col-md-3">
                <SummaryCard label="إجمالي القيود المعكوسة" value={formatEGP(detailedData.totals.totalReversedAmount)} tone="danger" />
              </div>
            </div>
          )}

          <div className="amana-card">
            <div className="amana-card-body p-0">
              <DataTable
                columns={detailedColumns}
                rows={detailedData?.items || []}
                loading={detailedLoading}
                onRetry={reloadDetailed}
                pagination={detailedData?.pagination}
                onPageChange={(page) => setFilters({ ...filters, page })}
              />
            </div>
          </div>
        </>
      )}

      {activeTab === 'bulk' && (
        <div className="amana-card">
          <div className="amana-card-header">
            <h2 className="h6 fw-bold mb-0">تقرير التكليفات الجماعية ونسب التنفيذ</h2>
          </div>
          <div className="amana-card-body p-0">
            <DataTable
              loading={bulkLoading}
              onRetry={reloadBulk}
              rows={bulkReports || []}
              columns={[
                { key: 'reference', label: 'رقم التكليف', render: (r) => <span className="tabular-nums fw-semibold">{r.reference}</span> },
                { key: 'assistanceTypeLabelAr', label: 'نوع المساعدة' },
                { key: 'distributorName', label: 'المندوب' },
                {
                  key: 'counts',
                  label: 'المستفيدون (مكتمل / منتظر / متعذر)',
                  render: (r) => (
                    <span className="tabular-nums small">
                      <strong className="text-success">{r.completedCount}</strong> / {r.pendingCount} /{' '}
                      <span className="text-danger">{r.failedCount}</span> (إجمالي {r.totalBeneficiaries})
                    </span>
                  ),
                },
                {
                  key: 'total',
                  label: 'إجمالي المخصص',
                  render: (r) => (
                    <span className="tabular-nums fw-bold text-primary">
                      {formatAssistanceValue({ amount: r.totalAmount, quantity: r.totalQuantity, unitType: r.unitType, unitLabel: r.unitLabel })}
                    </span>
                  ),
                },
                {
                  key: 'distributed',
                  label: 'المنفذ فعلياً',
                  render: (r) => (
                    <span className="tabular-nums text-success">
                      {formatAssistanceValue({ amount: r.distributedAmount, quantity: r.distributedQuantity, unitType: r.unitType, unitLabel: r.unitLabel })}
                    </span>
                  ),
                },
                { key: 'status', label: 'الحالة', render: (r) => <StatusBadge status={r.status} group="assignment" /> },
                {
                  key: 'actions',
                  label: 'التفاصيل',
                  render: (r) => (
                    <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => openBulkDetails(r.id)}>
                      <Eye size={13} className="ms-1" /> البنود والمصادر
                    </button>
                  ),
                },
              ]}
            />
          </div>
        </div>
      )}

      {activeTab === 'distributors' && (
        <div className="d-flex flex-column gap-3">
          <div className="amana-card">
            <div className="amana-card-header">
              <h2 className="h6 fw-bold mb-0">ملخص أداء المناديب والعهد المالية والعينية</h2>
              <select className="form-select form-select-sm w-auto" value={selectedDistReportId} onChange={(e) => setSelectedDistReportId(e.target.value)}>
                <option value="">اختر مندوباً للتقرير التفصيلي...</option>
                {(distributors || []).map((d) => (
                  <option key={d.id} value={d.id}>{d.name} ({d.code})</option>
                ))}
              </select>
            </div>
            <div className="amana-card-body p-0">
              <DataTable
                loading={distSummaryLoading}
                rows={distSummary || []}
                columns={[
                  { key: 'name', label: 'المندوب', render: (r) => <span className="fw-bold">{r.distributorName} ({r.distributorCode})</span> },
                  {
                    key: 'totalCustodyReceived',
                    label: 'العهدة المستلمة',
                    render: (r) => (
                      <div className="tabular-nums">
                        <div>{formatEGP(r.totalCustodyReceived)}</div>
                        {(r.totalCustodyReceivedQty || 0) > 0 && <div className="small text-muted">{formatNumber(r.totalCustodyReceivedQty)} وحدة</div>}
                      </div>
                    ),
                  },
                  {
                    key: 'totalDistributed',
                    label: 'إجمالي المنصرف',
                    render: (r) => (
                      <div className="tabular-nums text-success fw-bold">
                        <div>{formatEGP(r.totalDistributed)}</div>
                        {(r.totalDistributedQty || 0) > 0 && <div className="small">{formatNumber(r.totalDistributedQty)} وحدة</div>}
                      </div>
                    ),
                  },
                  { key: 'totalReturned', label: 'المرتجع', render: (r) => <span className="tabular-nums">{formatEGP(r.totalReturned)}</span> },
                  {
                    key: 'remainingCustodyBalance',
                    label: 'المتبقي بالعهدة',
                    render: (r) => (
                      <div className="tabular-nums text-primary fw-bold">
                        <div>{formatEGP(r.remainingCustodyBalance)}</div>
                        {(r.remainingCustodyQuantity || 0) !== 0 && <div className="small">{formatNumber(r.remainingCustodyQuantity)} وحدة</div>}
                      </div>
                    ),
                  },
                  { key: 'completedCount', label: 'عمليات ناجحة', render: (r) => <span className="tabular-nums">{formatNumber(r.completedCount)}</span> },
                  { key: 'failedAttemptsCount', label: 'متعذرة', render: (r) => <span className="tabular-nums text-warning">{formatNumber(r.failedAttemptsCount)}</span> },
                ]}
              />
            </div>
          </div>

          {selectedDistReportId && !singleDistLoading && singleDistReport && (
            <div className="amana-card">
              <div className="amana-card-header">
                <h3 className="h6 fw-bold mb-0">كشف التسوية والمطابقة للمندوب: {singleDistReport.distributor?.name}</h3>
              </div>
              <div className="amana-card-body">
                <div className="row g-2 mb-3">
                  <div className="col-6 col-md-3">
                    <SummaryCard label="الرصيد الافتتاحي" value={formatEGP(singleDistReport.reconciliation?.openingBalance)} />
                  </div>
                  <div className="col-6 col-md-3">
                    <SummaryCard label="عهد جديدة مستلمة" value={formatEGP(singleDistReport.reconciliation?.newCustodyReceived)} />
                  </div>
                  <div className="col-6 col-md-3">
                    <SummaryCard label="منصرف مكتمل" value={formatEGP(singleDistReport.reconciliation?.completedDistributions)} tone="success" />
                  </div>
                  <div className="col-6 col-md-3">
                    <SummaryCard label="الرصيد الختامي" value={formatEGP(singleDistReport.reconciliation?.closingBalance)} tone="primary" />
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'types' && (
        <div className="amana-card">
          <div className="amana-card-header">
            <h2 className="h6 fw-bold mb-0">تقرير مستقل حسب نوع المساعدة</h2>
            <select className="form-select form-select-sm w-auto" value={selectedTypeKey} onChange={(e) => setSelectedTypeKey(e.target.value)}>
              {(types || []).map((t) => (
                <option key={t.key} value={t.key}>{t.nameAr}</option>
              ))}
            </select>
          </div>
          <div className="amana-card-body">
            {!typeReportLoading && typeReport && (
              <div className="row g-3">
                <div className="col-6 col-md-3">
                  <SummaryCard
                    label="إجمالي التبرعات الواردة"
                    value={formatAssistanceValue({
                      amount: typeReport.summary?.totalReceived,
                      quantity: typeReport.summary?.totalReceivedQty,
                      unitType: typeReport.unitType,
                      unitLabel: typeReport.unitLabelAr,
                    })}
                  />
                </div>
                <div className="col-6 col-md-3">
                  <SummaryCard
                    label="إجمالي المخصص"
                    value={formatAssistanceValue({
                      amount: typeReport.summary?.totalAllocated,
                      quantity: typeReport.summary?.totalAllocatedQty,
                      unitType: typeReport.unitType,
                      unitLabel: typeReport.unitLabelAr,
                    })}
                  />
                </div>
                <div className="col-6 col-md-3">
                  <SummaryCard
                    label="المنصرف الفعلي للمستفيدين"
                    value={formatAssistanceValue({
                      amount: typeReport.summary?.totalActuallyDistributed,
                      quantity: typeReport.summary?.totalActuallyDistributedQty,
                      unitType: typeReport.unitType,
                      unitLabel: typeReport.unitLabelAr,
                    })}
                    tone="success"
                  />
                </div>
                <div className="col-6 col-md-3">
                  <SummaryCard
                    label="الرصيد المتبقي الكلي"
                    value={formatAssistanceValue({
                      amount: typeReport.summary?.remainingBalance,
                      quantity: typeReport.summary?.remainingBalanceQty,
                      unitType: typeReport.unitType,
                      unitLabel: typeReport.unitLabelAr,
                    })}
                    tone="warning"
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'beneficiary' && (
        <div className="amana-card">
          <div className="amana-card-body">
            <div className="mb-4">
              <BeneficiarySearchSelect
                value={selectedBeneficiary}
                onChange={setSelectedBeneficiary}
                label="ابحث عن المستفيد لعرض سجل مساعداته الكامل"
              />
            </div>

            {selectedBeneficiary && !benHistoryLoading && benHistory && (
              <>
                <div className="row g-3 mb-4">
                  <div className="col-6 col-md-3">
                    <SummaryCard label="إجمالي المساعدات النقدية المستلمة" value={formatEGP(benHistory.summary?.totalCompletedReceived)} tone="success" />
                  </div>
                  <div className="col-6 col-md-3">
                    <SummaryCard label="إجمالي الحصص العينية" value={`${formatNumber(benHistory.summary?.totalCompletedQuantity || 0)} وحدة`} tone="info" />
                  </div>
                  <div className="col-6 col-md-3">
                    <SummaryCard label="عدد مرات الصرف المكتملة" value={formatNumber(benHistory.summary?.completedCount)} />
                  </div>
                  <div className="col-6 col-md-3">
                    <SummaryCard label="عمليات غير مكتملة" value={formatNumber((benHistory.nonCompletedAttempts || []).length)} tone="warning" />
                  </div>
                </div>

                <h6 className="fw-bold mb-2">المساعدات المستلمة فعلياً (مكتملة)</h6>
                <DataTable
                  rows={benHistory.completedAssistance || []}
                  columns={[
                    { key: 'reference', label: 'المرجع', render: (r) => <span className="tabular-nums">{r.reference}</span> },
                    { key: 'assistanceTypeLabelAr', label: 'النوع' },
                    { key: 'assignmentReference', label: 'مرجع التكليف' },
                    { key: 'distributorName', label: 'المندوب' },
                    {
                      key: 'amount',
                      label: 'القيمة / الكمية',
                      render: (r) => (
                        <span className="tabular-nums fw-bold text-success">
                          {formatAssistanceValue({ amount: r.amount, quantity: r.quantity, unitType: r.unitType, unitLabel: r.unitLabel })}
                        </span>
                      ),
                    },
                    { key: 'date', label: 'تاريخ الاستلام', render: (r) => formatDateAr(r.date) },
                  ]}
                />
              </>
            )}
          </div>
        </div>
      )}

      {/* Traceability Drilldown Modal */}
      {traceData && (
        <div className="modal d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(15, 23, 42, 0.55)' }}>
          <div className="modal-dialog modal-lg modal-dialog-scrollable">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title fw-bold">سلسلة التتبع الكاملة للعملية: {traceData.disbursement?.reference}</h5>
                <button type="button" className="btn-close" onClick={() => setTraceData(null)} />
              </div>
              <div className="modal-body small">
                <div className="mb-3 p-3 bg-light rounded border">
                  <div><strong>المستفيد:</strong> {traceData.beneficiary?.fullName} ({traceData.beneficiary?.beneficiaryCode})</div>
                  <div><strong>المندوب:</strong> {traceData.distributor?.name} ({traceData.distributor?.code})</div>
                  <div><strong>مرجع التكليف:</strong> {traceData.assignment?.reference || '—'}</div>
                  <div>
                    <strong>القيمة المنصرفة:</strong>{' '}
                    <span className="tabular-nums fw-bold text-success">
                      {formatAssistanceValue({
                        amount: traceData.disbursement?.amount,
                        quantity: traceData.disbursement?.quantity,
                        unitType: traceData.disbursement?.unitType,
                        unitLabel: traceData.disbursement?.unitLabel,
                      })}
                    </span>
                  </div>
                  {traceData.receipt && <div><strong>رقم الإيصال:</strong> <span className="tabular-nums">{traceData.receipt.receiptNumber}</span></div>}
                </div>

                <h6 className="fw-bold">مصادر التبرعات الأصلية الممولة لهذا الصرف:</h6>
                <ul className="list-group mb-3">
                  {(traceData.originalDonations || []).map((s, idx) => (
                    <li key={idx} className="list-group-item d-flex justify-content-between">
                      <span>
                        {s.donation?.reference || s.assistanceType} — {s.donation?.donorName || 'تبرع'} ({s.donation?.donationTypeKey || s.assistanceType})
                      </span>
                      <span className="tabular-nums fw-bold">
                        {formatAssistanceValue({
                          amount: s.amountAttributed,
                          quantity: s.quantityAttributed,
                          unitType: traceData.disbursement?.unitType,
                          unitLabel: traceData.disbursement?.unitLabel,
                        })}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Assignment Drilldown Modal */}
      {bulkDetailModal && (
        <div className="modal d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(15, 23, 42, 0.55)' }}>
          <div className="modal-dialog modal-lg modal-dialog-scrollable">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title fw-bold">تفاصيل التكليف الجماعي: {bulkDetailModal.reference}</h5>
                <button type="button" className="btn-close" onClick={() => setBulkDetailModal(null)} />
              </div>
              <div className="modal-body small">
                <div className="mb-3">
                  <strong>بنود المستفيدين ({bulkDetailModal.items?.length || 0}):</strong>
                </div>
                <div className="table-responsive">
                  <table className="table table-sm align-middle mb-0">
                    <thead className="table-light">
                      <tr>
                        <th>المستفيد</th>
                        <th>المندوب</th>
                        <th>المعتمد</th>
                        <th>الحالة</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(bulkDetailModal.items || []).map((it) => (
                        <tr key={it.id}>
                          <td>{it.beneficiaryName}</td>
                          <td>{it.distributorName || '—'}</td>
                          <td className="tabular-nums fw-bold">
                            {formatAssistanceValue({
                              amount: it.approvedAmount,
                              quantity: it.approvedQuantity,
                              unitType: it.unitType,
                              unitLabel: it.unitLabel,
                            })}
                          </td>
                          <td><StatusBadge status={it.status} group="assignment" /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-light border" onClick={() => setBulkDetailModal(null)}>
                  إغلاق
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
