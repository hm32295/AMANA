import React, { useState } from 'react';
import { authApi } from '../../api/authApi';
import { useApi } from '../../hooks/useApi';
import { formatDateAr } from '../../utils/formatters';
import PageHeader from '../../components/PageHeader';
import DataTable from '../../components/DataTable';

export default function AuditLogsPage() {
  const [page, setPage] = useState(1);
  const [entityType, setEntityType] = useState('');
  const { data, loading, error, reload } = useApi(
    () => authApi.listAuditLogs({ page, limit: 30, ...(entityType ? { entityType } : {}) }),
    [page, entityType]
  );

  const columns = [
    { key: 'createdAt', label: 'التوقيت', render: (r) => <span className="tabular-nums small text-muted">{formatDateAr(r.createdAt)}</span> },
    { key: 'user', label: 'المستخدم', render: (r) => (r.userId ? `${r.userId.name} (${r.userId.code})` : r.userRole) },
    { key: 'action', label: 'الإجراء', render: (r) => <span className="fw-bold tabular-nums small">{r.action}</span> },
    { key: 'entityType', label: 'الكيان', render: (r) => r.entityType },
    { key: 'entityId', label: 'المعرف', render: (r) => <span className="tabular-nums small text-muted">{r.entityId || '—'}</span> },
  ];

  return (
    <div>
      <PageHeader title="سجل المراجعة والرقابة (Audit Logs)" subtitle="توثيق كل التعديلات والعمليات الحساسة وتاريخها الزمني ومنفذها" />

      <div className="amana-card mb-3">
        <div className="amana-card-body d-flex align-items-center gap-2">
          <label className="small text-muted mb-0">تصفية حسب الكيان:</label>
          <select
            className="form-select form-select-sm w-auto"
            value={entityType}
            onChange={(e) => {
              setEntityType(e.target.value);
              setPage(1);
            }}
          >
            <option value="">الكل</option>
            <option value="Beneficiary">المستفيدون</option>
            <option value="BeneficiaryRequest">طلبات التسجيل</option>
            <option value="Donation">التبرعات</option>
            <option value="Allocation">التخصيصات</option>
            <option value="Assignment">التكليفات الجماعية</option>
            <option value="Disbursement">عمليات الصرف</option>
            <option value="CustodyTransaction">حركات العهدة</option>
            <option value="User">المستخدمون والمشرفون</option>
          </select>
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
            onPageChange={setPage}
          />
        </div>
      </div>
    </div>
  );
}
