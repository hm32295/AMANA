import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import { Plus, Layers, Users, Eye, RefreshCw, Search, Trash2, AlertTriangle } from 'lucide-react';
import { financeApi } from '../../api/financeApi';
import { authApi } from '../../api/authApi';
import { beneficiariesApi } from '../../api/beneficiariesApi';
import { useApi } from '../../hooks/useApi';
import { VERIFICATION_MODES } from '../../constants/amana';
import {
  extractApiError,
  formatAssistanceValue,
  formatDateAr,
  formatNumber,
} from '../../utils/formatters';
import PageHeader from '../../components/PageHeader';
import DataTable from '../../components/DataTable';
import StatusBadge from '../../components/StatusBadge';

export default function AssignmentsPage() {
  const { data: assignments, loading, error, reload } = useApi(() => financeApi.listAssignments(), []);
  const { data: allocations, reload: reloadAllocations } = useApi(() => financeApi.listAllocations(), []);
  const { data: balances, reload: reloadBalances } = useApi(() => financeApi.getDonationBalances(), []);
  const { data: types } = useApi(() => financeApi.listDonationTypes(false), []);
  const { data: distributors } = useApi(() => authApi.listDistributors(), []);

  // Modal tabs: 'bulk' | 'allocations' | null
  const [modalMode, setModalMode] = useState(null);
  const [saving, setSaving] = useState(false);

  // Common assignment fields
  const [assistanceType, setAssistanceType] = useState('zakat_al_mal');
  const [distributorId, setDistributorId] = useState('');
  const [verificationMethodOverride, setVerificationMethodOverride] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [notes, setNotes] = useState('');

  // Bulk beneficiary picker & customization
  const [benQuery, setBenQuery] = useState('');
  const [benPage, setBenPage] = useState(1);
  const [benList, setBenList] = useState([]);
  const [benPagination, setBenPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [benLoading, setBenLoading] = useState(false);

  // Map beneficiaryId -> { beneficiary, amount, quantity, instructions }
  const [selectedEntries, setSelectedEntries] = useState([]);
  const [commonValue, setCommonValue] = useState('');

  // Optional Multi-Source Funding Breakdown
  const [useMultiSource, setUseMultiSource] = useState(false);
  const [fundingSources, setFundingSources] = useState([{ assistanceType: '', amount: '', quantity: '' }]);

  // Legacy allocation wrapping
  const [selectedAllocationIds, setSelectedAllocationIds] = useState([]);

  // Parent Assignment Drill-down & Reassignment
  const [detailsModal, setDetailsModal] = useState({ open: false, data: null, loading: false });
  const [reassignIds, setReassignIds] = useState([]);
  const [reassignDistributorId, setReassignDistributorId] = useState('');
  const [reassignNote, setReassignNote] = useState('');
  const [reassigning, setReassigning] = useState(false);

  const selectedTypeDoc = useMemo(
    () => (types || []).find((t) => t.key === assistanceType) || { unitType: 'cash', unitLabelAr: 'ج.م' },
    [types, assistanceType]
  );
  const isInKind = selectedTypeDoc.unitType === 'in_kind';
  const unitLabel = selectedTypeDoc.unitLabelAr || (isInKind ? 'وحدة' : 'ج.م');

  const currentTypeBalance = useMemo(
    () => (balances || []).find((b) => b.assistanceType === assistanceType),
    [balances, assistanceType]
  );
  const availablePool = isInKind
    ? currentTypeBalance?.availableToAllocateQty || 0
    : currentTypeBalance?.availableToAllocate || 0;

  const totalRequested = useMemo(() => {
    return Number(
      selectedEntries
        .reduce((sum, entry) => sum + Number(isInKind ? entry.quantity || 0 : entry.amount || 0), 0)
        .toFixed(2)
    );
  }, [selectedEntries, isInKind]);

  const compatibleSourceTypes = useMemo(
    () => (types || []).filter((t) => t.unitType === selectedTypeDoc.unitType),
    [types, selectedTypeDoc.unitType]
  );

  const fundingSourcesSum = useMemo(() => {
    return Number(
      fundingSources
        .reduce((sum, src) => sum + Number(isInKind ? src.quantity || 0 : src.amount || 0), 0)
        .toFixed(2)
    );
  }, [fundingSources, isInKind]);

  const loadApprovedBeneficiaries = useCallback(async (qStr, pageNum) => {
    setBenLoading(true);
    try {
      const res = await beneficiariesApi.listAdmin({
        eligibilityStatus: 'APPROVED',
        page: pageNum,
        limit: 15,
        ...(qStr.trim() ? { q: qStr.trim() } : {}),
      });
      setBenList(res.data || []);
      setBenPagination(res.pagination || { page: pageNum, totalPages: 1, total: 0 });
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setBenLoading(false);
    }
  }, []);

  useEffect(() => {
    if (modalMode === 'bulk') {
      loadApprovedBeneficiaries(benQuery, benPage);
    }
  }, [modalMode, benPage, loadApprovedBeneficiaries]);

  const openBulkModal = () => {
    if (types && types.length > 0 && !types.find((t) => t.key === assistanceType)) {
      setAssistanceType(types[0].key);
    }
    setSelectedEntries([]);
    setCommonValue('');
    setUseMultiSource(false);
    setFundingSources([{ assistanceType, amount: '', quantity: '' }]);
    setBenQuery('');
    setBenPage(1);
    setModalMode('bulk');
  };

  const isSelectedBen = (id) => selectedEntries.some((e) => e.beneficiaryId === id);

  const toggleSelectBeneficiary = (ben) => {
    const id = String(ben.id || ben._id);
    setSelectedEntries((prev) => {
      if (prev.some((e) => e.beneficiaryId === id)) {
        return prev.filter((e) => e.beneficiaryId !== id);
      }
      const fallbackVal = commonValue ? Number(commonValue) : '';
      return [
        ...prev,
        {
          beneficiaryId: id,
          fullName: ben.fullName,
          beneficiaryCode: ben.beneficiaryCode,
          governorate: ben.governorate,
          amount: isInKind ? 0 : fallbackVal,
          quantity: isInKind ? fallbackVal : 0,
          instructions: '',
        },
      ];
    });
  };

  const selectAllOnCurrentPage = () => {
    const fallbackVal = commonValue ? Number(commonValue) : '';
    setSelectedEntries((prev) => {
      const existingMap = new Map(prev.map((e) => [e.beneficiaryId, e]));
      for (const ben of benList) {
        const id = String(ben.id || ben._id);
        if (!existingMap.has(id)) {
          existingMap.set(id, {
            beneficiaryId: id,
            fullName: ben.fullName,
            beneficiaryCode: ben.beneficiaryCode,
            governorate: ben.governorate,
            amount: isInKind ? 0 : fallbackVal,
            quantity: isInKind ? fallbackVal : 0,
            instructions: '',
          });
        }
      }
      return Array.from(existingMap.values());
    });
  };

  const applyCommonValueToAll = () => {
    const num = Number(commonValue);
    if (!Number.isFinite(num) || num <= 0) {
      toast.warning('أدخل قيمة أو كمية موحدة أكبر من صفر');
      return;
    }
    setSelectedEntries((prev) =>
      prev.map((entry) => ({
        ...entry,
        amount: isInKind ? 0 : num,
        quantity: isInKind ? num : 0,
      }))
    );
  };

  const updateEntryField = (beneficiaryId, field, value) => {
    setSelectedEntries((prev) =>
      prev.map((entry) => (entry.beneficiaryId === beneficiaryId ? { ...entry, [field]: value } : entry))
    );
  };

  const handleBulkSubmit = async (e) => {
    e.preventDefault();
    if (selectedEntries.length === 0) {
      toast.warning('يجب اختيار مستفيد واحد معتمد على الأقل');
      return;
    }
    const invalidEntry = selectedEntries.find((entry) =>
      isInKind ? Number(entry.quantity) <= 0 : Number(entry.amount) <= 0
    );
    if (invalidEntry) {
      toast.warning(`أدخل قيمة صالحة للمستفيد (${invalidEntry.fullName})`);
      return;
    }

    if (useMultiSource) {
      const cleanSources = fundingSources.filter((s) => s.assistanceType);
      if (cleanSources.length === 0 || Math.abs(fundingSourcesSum - totalRequested) > 0.01) {
        toast.warning('مجموع مصادر التمويل المتعددة يجب أن يساوي إجمالي التكليف بدقة');
        return;
      }
    }

    setSaving(true);
    try {
      const payload = {
        assistanceType,
        ...(distributorId ? { distributorId } : {}),
        ...(verificationMethodOverride ? { verificationMethodOverride } : {}),
        ...(dueDate ? { dueDate } : {}),
        ...(notes.trim() ? { notes: notes.trim() } : {}),
        items: selectedEntries.map((entry) => ({
          beneficiaryId: entry.beneficiaryId,
          ...(isInKind ? { quantity: Number(entry.quantity) } : { amount: Number(entry.amount) }),
          ...(entry.instructions ? { instructions: entry.instructions } : {}),
        })),
        ...(useMultiSource
          ? {
              fundingSources: fundingSources
                .filter((s) => s.assistanceType)
                .map((s) => ({
                  assistanceType: s.assistanceType,
                  ...(isInKind ? { quantity: Number(s.quantity) } : { amount: Number(s.amount) }),
                })),
            }
          : {}),
      };
      const res = await financeApi.createBulkAssignment(payload);
      toast.success(res.message || `تم إنشاء التكليف الجماعي لعدد ${selectedEntries.length} مستفيد`);
      setModalMode(null);
      reload();
      reloadAllocations();
      reloadBalances();
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setSaving(false);
    }
  };

  const eligibleAllocations = (allocations || []).filter((a) => a.status === 'APPROVED');

  const handleLegacyAllocSubmit = async (e) => {
    e.preventDefault();
    if (selectedAllocationIds.length === 0) {
      toast.warning('يرجى تحديد تخصيص واحد على الأقل');
      return;
    }
    setSaving(true);
    try {
      await financeApi.createAssignment({
        distributorId,
        verificationMethodOverride: verificationMethodOverride || null,
        notes,
        items: selectedAllocationIds.map((allocationId) => ({ allocationId })),
      });
      toast.success('تم تكليف المندوب بالتخصيصات المحددة بنجاح');
      setModalMode(null);
      setSelectedAllocationIds([]);
      reload();
      reloadAllocations();
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setSaving(false);
    }
  };

  const openDetails = async (assignmentRow) => {
    setDetailsModal({ open: true, data: null, loading: true });
    setReassignIds([]);
    setReassignDistributorId('');
    setReassignNote('');
    try {
      const details = await financeApi.getAssignmentDetails(assignmentRow.id || assignmentRow._id);
      setDetailsModal({ open: true, data: details, loading: false });
    } catch (err) {
      toast.error(extractApiError(err));
      setDetailsModal({ open: false, data: null, loading: false });
    }
  };

  const toggleReassignItem = (id) => {
    setReassignIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleReassignSubmit = async (e) => {
    e.preventDefault();
    if (!detailsModal.data || !reassignDistributorId) return;
    setReassigning(true);
    try {
      await financeApi.reassignAssignmentItems(detailsModal.data.id, {
        ...(reassignIds.length > 0 ? { itemIds: reassignIds } : {}),
        newDistributorId: reassignDistributorId,
        ...(reassignNote ? { instructions: reassignNote } : {}),
      });
      toast.success('تم إعادة إسناد البنود غير المكتملة بنجاح');
      const refreshed = await financeApi.getAssignmentDetails(detailsModal.data.id);
      setDetailsModal({ open: true, data: refreshed, loading: false });
      setReassignIds([]);
      reload();
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setReassigning(false);
    }
  };

  const columns = [
    { key: 'reference', label: 'رقم التكليف', render: (r) => <span className="tabular-nums fw-semibold">{r.reference}</span> },
    {
      key: 'assistanceType',
      label: 'نوع المساعدة',
      render: (r) => (
        <div>
          <span className="fw-semibold">{r.assistanceType}</span>
          <div className="small text-muted">{r.unitType === 'in_kind' ? `عيني (${r.unitLabel})` : 'نقدي (ج.م)'}</div>
        </div>
      ),
    },
    { key: 'distributor', label: 'المندوب', render: (r) => r.distributorId?.name || <span className="text-muted">غير محدد / متعدد</span> },
    {
      key: 'progress',
      label: 'إنجاز المستفيدين',
      render: (r) => (
        <span className="tabular-nums">
          <strong className="text-success">{formatNumber(r.completedCount || 0)}</strong> / {formatNumber(r.totalBeneficiaries || r.items?.length || 0)}
        </span>
      ),
    },
    {
      key: 'totalAssigned',
      label: 'إجمالي التكليف',
      render: (r) => (
        <span className="tabular-nums fw-bold text-primary">
          {formatAssistanceValue({
            amount: r.totalAmount || (r.items || []).reduce((s, i) => s + Number(i.approvedAmount || 0), 0),
            quantity: r.totalQuantity || (r.items || []).reduce((s, i) => s + Number(i.approvedQuantity || 0), 0),
            unitType: r.unitType || 'cash',
            unitLabel: r.unitLabel || 'ج.م',
          })}
        </span>
      ),
    },
    { key: 'status', label: 'الحالة', render: (r) => <StatusBadge status={r.status} group="assignment" /> },
    { key: 'createdAt', label: 'التاريخ', render: (r) => <span className="small text-muted">{formatDateAr(r.assignmentDate || r.createdAt, false)}</span> },
    {
      key: 'actions',
      label: 'تفاصيل',
      render: (r) => (
        <button type="button" className="btn btn-sm btn-outline-primary d-inline-flex align-items-center gap-1" onClick={() => openDetails(r)}>
          <Eye size={14} /> عرض وإعادة إسناد
        </button>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="التكليفات الجماعية وتوزيع المهام"
        subtitle="تكليف عشرات أو مئات المستفيدين في معاملة واحدة (نقدي أو عيني) مع دعم تعدد مصادر التمويل وإعادة إسناد البنود غير المكتملة"
        actions={
          <div className="d-flex gap-2">
            <button type="button" className="btn btn-light border" onClick={() => setModalMode('allocations')}>
              <Layers size={16} className="ms-1" /> إسناد تخصيصات سابقة ({eligibleAllocations.length})
            </button>
            <button type="button" className="btn amana-btn-primary" onClick={openBulkModal}>
              <Plus size={16} className="ms-1" /> إنشاء تكليف جماعي مباشر
            </button>
          </div>
        }
      />

      <div className="amana-card">
        <div className="amana-card-body p-0">
          <DataTable columns={columns} rows={assignments || []} loading={loading} error={error} onRetry={reload} />
        </div>
      </div>

      {/* BULK BENEFICIARY ASSIGNMENT MODAL */}
      {modalMode === 'bulk' && (
        <div className="modal d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(15, 23, 42, 0.55)' }}>
          <div className="modal-dialog modal-xl modal-dialog-scrollable">
            <form className="modal-content" onSubmit={handleBulkSubmit}>
              <div className="modal-header">
                <h5 className="modal-title fw-bold d-flex align-items-center gap-2">
                  <Users size={18} /> إنشاء تكليف جماعي للمستفيدين (Bulk Assignment)
                </h5>
                <button type="button" className="btn-close" onClick={() => setModalMode(null)} />
              </div>

              <div className="modal-body d-flex flex-column gap-3">
                {/* 1. Assistance Type, Distributor, Policy */}
                <div className="row g-3 bg-light p-3 rounded border">
                  <div className="col-md-4">
                    <label className="form-label small fw-semibold">نوع التبرع / المساعدة *</label>
                    <select
                      required
                      className="form-select"
                      value={assistanceType}
                      onChange={(e) => {
                        setAssistanceType(e.target.value);
                        setFundingSources([{ assistanceType: e.target.value, amount: '', quantity: '' }]);
                      }}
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
                            {t.nameAr} — متاح: {availText}
                          </option>
                        );
                      })}
                    </select>
                    <div className="small text-primary mt-1 tabular-nums">
                      الرصيد المتاح للتخصيص: <strong>{formatAssistanceValue({ amount: availablePool, quantity: availablePool, unitType: selectedTypeDoc.unitType, unitLabel })}</strong>
                    </div>
                  </div>

                  <div className="col-md-3">
                    <label className="form-label small fw-semibold">المندوب المسؤول (اختياري)</label>
                    <select className="form-select" value={distributorId} onChange={(e) => setDistributorId(e.target.value)}>
                      <option value="">بدون تحديد مندوب حالياً</option>
                      {(distributors || []).filter((d) => d.status === 'active').map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name} ({d.code})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="col-md-3">
                    <label className="form-label small fw-semibold">سياسة التحقق</label>
                    <select
                      className="form-select"
                      value={verificationMethodOverride}
                      onChange={(e) => setVerificationMethodOverride(e.target.value)}
                    >
                      <option value="">افتراضي النظام</option>
                      {VERIFICATION_MODES.map((m) => (
                        <option key={m.key} value={m.key}>
                          {m.labelAr}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="col-md-2">
                    <label className="form-label small fw-semibold">تاريخ الاستحقاق</label>
                    <input type="date" className="form-control" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
                  </div>
                </div>

                {/* 2. Server-side Paginated Approved Beneficiary Picker */}
                <div className="row g-3">
                  <div className="col-lg-6">
                    <div className="border rounded p-3 h-100 d-flex flex-column">
                      <div className="d-flex justify-content-between align-items-center mb-2 gap-2 flex-wrap">
                        <strong className="small">1. اختيار المستفيدين المعتمدين</strong>
                        <button type="button" className="btn btn-sm btn-outline-primary" onClick={selectAllOnCurrentPage} disabled={benList.length === 0}>
                          تحديد كل الصفحة ({benList.length})
                        </button>
                      </div>

                      <div className="input-group input-group-sm mb-2">
                        <input
                          type="text"
                          className="form-control"
                          placeholder="بحث بالاسم أو الكود أو المحافظة..."
                          value={benQuery}
                          onChange={(e) => setBenQuery(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              setBenPage(1);
                              loadApprovedBeneficiaries(benQuery, 1);
                            }
                          }}
                        />
                        <button
                          type="button"
                          className="btn btn-outline-secondary"
                          onClick={() => {
                            setBenPage(1);
                            loadApprovedBeneficiaries(benQuery, 1);
                          }}
                        >
                          <Search size={14} /> بحث
                        </button>
                      </div>

                      <div className="list-group flex-grow-1 overflow-auto" style={{ maxHeight: 300 }}>
                        {benLoading ? (
                          <div className="text-center py-4 small text-muted">جاري تحميل المستفيدين...</div>
                        ) : benList.length === 0 ? (
                          <div className="text-center py-4 small text-muted">لا يوجد مستفيدون معتمدون مطابقون</div>
                        ) : (
                          benList.map((b) => {
                            const id = String(b.id || b._id);
                            const checked = isSelectedBen(id);
                            return (
                              <label key={id} className="list-group-item list-group-item-action d-flex align-items-center justify-content-between gap-2 small cursor-pointer">
                                <div className="d-flex align-items-center gap-2">
                                  <input
                                    type="checkbox"
                                    className="form-check-input mt-0"
                                    checked={checked}
                                    onChange={() => toggleSelectBeneficiary(b)}
                                  />
                                  <div>
                                    <div className="fw-bold">{b.fullName}</div>
                                    <div className="text-muted tabular-nums" style={{ fontSize: '0.72rem' }}>
                                      {b.beneficiaryCode} • {b.governorate}
                                    </div>
                                  </div>
                                </div>
                              </label>
                            );
                          })
                        )}
                      </div>

                      {benPagination.totalPages > 1 && (
                        <div className="d-flex justify-content-between align-items-center mt-2 small">
                          <button
                            type="button"
                            className="btn btn-sm btn-light border"
                            disabled={benPage <= 1}
                            onClick={() => setBenPage((p) => p - 1)}
                          >
                            السابق
                          </button>
                          <span className="tabular-nums text-muted">
                            صفحة {benPage} من {benPagination.totalPages} ({benPagination.total})
                          </span>
                          <button
                            type="button"
                            className="btn btn-sm btn-light border"
                            disabled={benPage >= benPagination.totalPages}
                            onClick={() => setBenPage((p) => p + 1)}
                          >
                            التالي
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* 3. Selected Beneficiaries + Common/Custom Amounts */}
                  <div className="col-lg-6">
                    <div className="border rounded p-3 h-100 d-flex flex-column">
                      <div className="d-flex justify-content-between align-items-center mb-2 gap-2 flex-wrap">
                        <strong className="small">2. قائمة المستفيدين المحددين ({selectedEntries.length})</strong>
                        {selectedEntries.length > 0 && (
                          <button type="button" className="btn btn-sm btn-link text-danger p-0" onClick={() => setSelectedEntries([])}>
                            تفريغ القائمة
                          </button>
                        )}
                      </div>

                      <div className="input-group input-group-sm mb-2">
                        <input
                          type="number"
                          min="1"
                          step={isInKind ? '1' : '0.01'}
                          className="form-control tabular-nums"
                          placeholder={isInKind ? `كمية موحدة (${unitLabel}) للجميع` : 'مبلغ موحد (ج.م) للجميع'}
                          value={commonValue}
                          onChange={(e) => setCommonValue(e.target.value)}
                        />
                        <button type="button" className="btn btn-outline-primary" onClick={applyCommonValueToAll}>
                          تطبيق على الكل
                        </button>
                      </div>

                      <div className="overflow-auto flex-grow-1" style={{ maxHeight: 300 }}>
                        {selectedEntries.length === 0 ? (
                          <div className="text-center py-5 small text-muted">
                            اختر مستفيداً أو أكثر من القائمة الجانبية لتحديد حصصهم
                          </div>
                        ) : (
                          <table className="table table-sm align-middle mb-0 small">
                            <thead className="table-light">
                              <tr>
                                <th>المستفيد</th>
                                <th style={{ width: 130 }}>{isInKind ? `الكمية (${unitLabel})` : 'المبلغ (ج.م)'}</th>
                                <th style={{ width: 40 }} />
                              </tr>
                            </thead>
                            <tbody>
                              {selectedEntries.map((entry) => (
                                <tr key={entry.beneficiaryId}>
                                  <td>
                                    <div className="fw-semibold">{entry.fullName}</div>
                                    <input
                                      type="text"
                                      className="form-control form-control-sm mt-1"
                                      placeholder="تعليمات خاصة (اختياري)"
                                      value={entry.instructions}
                                      onChange={(e) => updateEntryField(entry.beneficiaryId, 'instructions', e.target.value)}
                                    />
                                  </td>
                                  <td>
                                    <input
                                      type="number"
                                      min="1"
                                      step={isInKind ? '1' : '0.01'}
                                      required
                                      className="form-control form-control-sm tabular-nums"
                                      value={isInKind ? entry.quantity : entry.amount}
                                      onChange={(e) =>
                                        updateEntryField(
                                          entry.beneficiaryId,
                                          isInKind ? 'quantity' : 'amount',
                                          e.target.value
                                        )
                                      }
                                    />
                                  </td>
                                  <td>
                                    <button
                                      type="button"
                                      className="btn btn-sm text-danger p-1"
                                      onClick={() =>
                                        setSelectedEntries((prev) =>
                                          prev.filter((x) => x.beneficiaryId !== entry.beneficiaryId)
                                        )
                                      }
                                    >
                                      <Trash2 size={14} />
                                    </button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* 4. Multi-Source Funding Option + Summary */}
                <div className="border rounded p-3">
                  <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
                    <div className="form-check">
                      <input
                        id="multi-source-toggle"
                        type="checkbox"
                        className="form-check-input"
                        checked={useMultiSource}
                        onChange={(e) => setUseMultiSource(e.target.checked)}
                      />
                      <label htmlFor="multi-source-toggle" className="form-check-label small fw-semibold">
                        توزيع التمويل من عدة مصادر تبرع متوافقة (Multi-Source Funding Breakdown)
                      </label>
                    </div>
                    <div className="small tabular-nums">
                      إجمالي التكليف المطلوب:{' '}
                      <strong className={totalRequested > availablePool && !useMultiSource ? 'text-danger' : 'text-primary'}>
                        {formatAssistanceValue({ amount: totalRequested, quantity: totalRequested, unitType: selectedTypeDoc.unitType, unitLabel })}
                      </strong>
                    </div>
                  </div>

                  {totalRequested > availablePool && !useMultiSource && (
                    <div className="alert alert-warning small mt-2 mb-0 d-flex align-items-center gap-2 py-2">
                      <AlertTriangle size={15} />
                      <span>
                        تنبيه: الإجمالي المطلوب يتجاوز الرصيد المتاح حالياً في ({selectedTypeDoc.nameAr}). يمكنك تفعيل التمويل متعدد المصادر باستخدام الصدقات العامة إذا كان التصنيف غير مقيد.
                      </span>
                    </div>
                  )}

                  {useMultiSource && (
                    <div className="mt-3 pt-2 border-top">
                      <div className="small text-muted mb-2">
                        لا يمكن استخدام تبرعات مقيدة (مثل الزكاة أو الكفارة) لتمويل تصنيف مختلف؛ يمكن المزج مع المصادر العامة المتوافقة في الوحدة فقط.
                      </div>
                      {fundingSources.map((src, idx) => (
                        <div key={idx} className="row g-2 mb-2 align-items-center">
                          <div className="col-md-6">
                            <select
                              className="form-select form-select-sm"
                              value={src.assistanceType}
                              onChange={(e) =>
                                setFundingSources((prev) =>
                                  prev.map((row, i) => (i === idx ? { ...row, assistanceType: e.target.value } : row))
                                )
                              }
                            >
                              <option value="">اختر مصدر التمويل...</option>
                              {compatibleSourceTypes.map((ct) => {
                                const bal = (balances || []).find((b) => b.assistanceType === ct.key);
                                return (
                                  <option key={ct.key} value={ct.key}>
                                    {ct.nameAr} (متاح:{' '}
                                    {formatAssistanceValue({
                                      amount: bal?.availableToAllocate || 0,
                                      quantity: bal?.availableToAllocateQty || 0,
                                      unitType: ct.unitType,
                                      unitLabel: ct.unitLabelAr,
                                    })}
                                    )
                                  </option>
                                );
                              })}
                            </select>
                          </div>
                          <div className="col-md-4">
                            <input
                              type="number"
                              min="0.01"
                              step={isInKind ? '1' : '0.01'}
                              className="form-control form-control-sm tabular-nums"
                              placeholder={isInKind ? `الكمية (${unitLabel})` : 'المبلغ (ج.م)'}
                              value={isInKind ? src.quantity : src.amount}
                              onChange={(e) =>
                                setFundingSources((prev) =>
                                  prev.map((row, i) =>
                                    i === idx ? { ...row, [isInKind ? 'quantity' : 'amount']: e.target.value } : row
                                  )
                                )
                              }
                            />
                          </div>
                          <div className="col-md-2">
                            {fundingSources.length > 1 && (
                              <button
                                type="button"
                                className="btn btn-sm btn-outline-danger"
                                onClick={() => setFundingSources((prev) => prev.filter((_, i) => i !== idx))}
                              >
                                حذف
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                      <div className="d-flex justify-content-between align-items-center small">
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-secondary"
                          onClick={() => setFundingSources((prev) => [...prev, { assistanceType: '', amount: '', quantity: '' }])}
                        >
                          + إضافة مصدر تمويل آخر
                        </button>
                        <span className={`tabular-nums fw-bold ${Math.abs(fundingSourcesSum - totalRequested) > 0.01 ? 'text-danger' : 'text-success'}`}>
                          مجموع المصادر: {formatAssistanceValue({ amount: fundingSourcesSum, quantity: fundingSourcesSum, unitType: selectedTypeDoc.unitType, unitLabel })}
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                <div>
                  <label className="form-label small fw-semibold">ملاحظات وتعليمات عامة</label>
                  <input type="text" className="form-control" value={notes} onChange={(e) => setNotes(e.target.value)} />
                </div>
              </div>

              <div className="modal-footer d-flex justify-content-between">
                <div className="small text-muted tabular-nums">
                  سيتم إنشاء مهمة تكليف لعدد <strong>{selectedEntries.length}</strong> مستفيد وإصدار التخصيصات والقيود في معاملة ذرية واحدة
                </div>
                <div className="d-flex gap-2">
                  <button type="button" className="btn btn-light border" onClick={() => setModalMode(null)}>
                    إلغاء
                  </button>
                  <button type="submit" className="btn amana-btn-primary" disabled={saving || selectedEntries.length === 0}>
                    {saving ? 'جاري التنفيذ...' : 'اعتماد وتنفيذ التكليف الجماعي'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* LEGACY ALLOCATIONS WRAPPING MODAL */}
      {modalMode === 'allocations' && (
        <div className="modal d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(15, 23, 42, 0.5)' }}>
          <div className="modal-dialog modal-lg modal-dialog-scrollable">
            <form className="modal-content" onSubmit={handleLegacyAllocSubmit}>
              <div className="modal-header">
                <h5 className="modal-title fw-bold">إسناد تخصيصات معتمدة إلى مندوب</h5>
                <button type="button" className="btn-close" onClick={() => setModalMode(null)} />
              </div>
              <div className="modal-body">
                <div className="row g-3 mb-3">
                  <div className="col-md-6">
                    <label className="form-label small fw-semibold">المندوب *</label>
                    <select required className="form-select" value={distributorId} onChange={(e) => setDistributorId(e.target.value)}>
                      <option value="">اختر المندوب...</option>
                      {(distributors || []).filter((d) => d.status === 'active').map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name} ({d.code})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="col-md-6">
                    <label className="form-label small fw-semibold">سياسة التحقق</label>
                    <select
                      className="form-select"
                      value={verificationMethodOverride}
                      onChange={(e) => setVerificationMethodOverride(e.target.value)}
                    >
                      <option value="">افتراضي النظام</option>
                      {VERIFICATION_MODES.map((m) => (
                        <option key={m.key} value={m.key}>
                          {m.labelAr}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <label className="form-label small fw-semibold">التخصيصات المعتمدة المتاحة:</label>
                {eligibleAllocations.length === 0 ? (
                  <div className="alert alert-light border small text-muted">لا توجد تخصيصات غير مسندة حالياً.</div>
                ) : (
                  <div className="list-group mb-3">
                    {eligibleAllocations.map((a) => (
                      <label key={a._id} className="list-group-item d-flex align-items-center justify-content-between gap-2">
                        <div className="d-flex align-items-center gap-2">
                          <input
                            type="checkbox"
                            className="form-check-input mt-0"
                            checked={selectedAllocationIds.includes(a._id)}
                            onChange={() =>
                              setSelectedAllocationIds((prev) =>
                                prev.includes(a._id) ? prev.filter((x) => x !== a._id) : [...prev, a._id]
                              )
                            }
                          />
                          <div>
                            <div className="fw-bold">{a.beneficiaryId?.fullName}</div>
                            <div className="small text-muted tabular-nums">
                              {a.reference} • {a.assistanceType}
                            </div>
                          </div>
                        </div>
                        <span className="tabular-nums fw-bold text-primary">
                          {formatAssistanceValue({
                            amount: a.allocatedAmount,
                            quantity: a.allocatedQuantity,
                            unitType: a.unitType,
                            unitLabel: a.unitLabel,
                          })}
                        </span>
                      </label>
                    ))}
                  </div>
                )}
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-light border" onClick={() => setModalMode(null)}>
                  إلغاء
                </button>
                <button type="submit" className="btn amana-btn-primary" disabled={saving}>
                  {saving ? 'جاري الإنشاء...' : 'تأكيد الإسناد'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ASSIGNMENT DRILLDOWN & REASSIGNMENT MODAL */}
      {detailsModal.open && (
        <div className="modal d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(15, 23, 42, 0.55)' }}>
          <div className="modal-dialog modal-xl modal-dialog-scrollable">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title fw-bold">
                  تفاصيل التكليف الجماعي: {detailsModal.data?.reference || '...'}
                </h5>
                <button type="button" className="btn-close" onClick={() => setDetailsModal({ open: false, data: null, loading: false })} />
              </div>

              <div className="modal-body d-flex flex-column gap-3">
                {detailsModal.loading || !detailsModal.data ? (
                  <div className="text-center py-4 small text-muted">جاري تحميل تفاصيل التكليف...</div>
                ) : (
                  <>
                    <div className="row g-3 bg-light p-3 rounded border small">
                      <div className="col-md-3"><strong>النوع:</strong> {detailsModal.data.assistanceType}</div>
                      <div className="col-md-3"><strong>المندوب الافتراضي:</strong> {detailsModal.data.distributorId?.name || 'غير محدد / متعدد'}</div>
                      <div className="col-md-3">
                        <strong>إجمالي التكليف:</strong>{' '}
                        <span className="tabular-nums fw-bold text-primary">
                          {formatAssistanceValue({
                            amount: detailsModal.data.totalAmount,
                            quantity: detailsModal.data.totalQuantity,
                            unitType: detailsModal.data.unitType,
                            unitLabel: detailsModal.data.unitLabel,
                          })}
                        </span>
                      </div>
                      <div className="col-md-3">
                        <strong>الحالة:</strong> <StatusBadge status={detailsModal.data.status} group="assignment" />
                      </div>
                    </div>

                    {/* Source Donations Attribution */}
                    {Array.isArray(detailsModal.data.fundingSummary) && detailsModal.data.fundingSummary.length > 0 && (
                      <div className="border rounded p-3 small">
                        <strong className="d-block mb-2">مصادر التبرعات الممولة للتكليف:</strong>
                        <div className="d-flex flex-wrap gap-2">
                          {detailsModal.data.fundingSummary.map((fs, i) => (
                            <span key={i} className="badge text-bg-light border text-dark">
                              {fs.donation?.reference || fs.assistanceType} ({fs.donation?.donorName || 'تبرع'}):{' '}
                              {formatAssistanceValue({
                                amount: fs.amount,
                                quantity: fs.quantity,
                                unitType: detailsModal.data.unitType,
                                unitLabel: detailsModal.data.unitLabel,
                              })}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Reassign Incomplete Items Bar */}
                    {(detailsModal.data.items || []).some((it) => ['assigned', 'failed', 'in_progress'].includes(it.status)) && (
                      <form onSubmit={handleReassignSubmit} className="border rounded p-3 bg-light small">
                        <div className="fw-bold mb-2 d-flex align-items-center gap-2">
                          <RefreshCw size={15} /> إعادة إسناد البنود غير المكتملة إلى مندوب
                        </div>
                        <div className="row g-2 align-items-end">
                          <div className="col-md-4">
                            <label className="form-label mb-1">المندوب الجديد *</label>
                            <select
                              required
                              className="form-select form-select-sm"
                              value={reassignDistributorId}
                              onChange={(e) => setReassignDistributorId(e.target.value)}
                            >
                              <option value="">اختر المندوب...</option>
                              {(distributors || []).filter((d) => d.status === 'active').map((d) => (
                                <option key={d.id} value={d.id}>
                                  {d.name} ({d.code})
                                </option>
                              ))}
                            </select>
                          </div>
                          <div className="col-md-5">
                            <label className="form-label mb-1">تعليمات إعادة الإسناد (اختياري)</label>
                            <input
                              type="text"
                              className="form-control form-control-sm"
                              value={reassignNote}
                              onChange={(e) => setReassignNote(e.target.value)}
                            />
                          </div>
                          <div className="col-md-3">
                            <button type="submit" className="btn btn-sm amana-btn-primary w-100" disabled={reassigning}>
                              {reassigning
                                ? 'جاري الإسناد...'
                                : reassignIds.length > 0
                                  ? `إسناد المحدد (${reassignIds.length})`
                                  : 'إسناد جميع البنود غير المكتملة'}
                            </button>
                          </div>
                        </div>
                      </form>
                    )}

                    {/* Items Table */}
                    <div className="table-responsive">
                      <table className="table table-sm align-middle mb-0 small">
                        <thead className="table-light">
                          <tr>
                            <th style={{ width: 32 }} />
                            <th>المستفيد</th>
                            <th>المحافظة</th>
                            <th>المندوب المكلف</th>
                            <th>المعتمد</th>
                            <th>المسلم فعلياً</th>
                            <th>الحالة</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(detailsModal.data.items || []).map((it) => {
                            const canReassign = ['assigned', 'failed', 'in_progress'].includes(it.status);
                            return (
                              <tr key={it.id}>
                                <td>
                                  {canReassign && (
                                    <input
                                      type="checkbox"
                                      className="form-check-input"
                                      checked={reassignIds.includes(it.id)}
                                      onChange={() => toggleReassignItem(it.id)}
                                    />
                                  )}
                                </td>
                                <td className="fw-semibold">
                                  {it.beneficiaryName}
                                  {it.beneficiaryCode && <span className="text-muted ms-1">({it.beneficiaryCode})</span>}
                                </td>
                                <td>{it.governorate || '—'}</td>
                                <td>{it.distributorName || <span className="text-muted">غير محدد</span>}</td>
                                <td className="tabular-nums fw-bold text-primary">
                                  {formatAssistanceValue({
                                    amount: it.approvedAmount,
                                    quantity: it.approvedQuantity,
                                    unitType: it.unitType,
                                    unitLabel: it.unitLabel,
                                  })}
                                </td>
                                <td className="tabular-nums text-success">
                                  {formatAssistanceValue({
                                    amount: it.distributedAmount,
                                    quantity: it.distributedQuantity,
                                    unitType: it.unitType,
                                    unitLabel: it.unitLabel,
                                  })}
                                </td>
                                <td>
                                  <StatusBadge status={it.status} group="assignment" />
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-light border"
                  onClick={() => setDetailsModal({ open: false, data: null, loading: false })}
                >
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
