import React, { useState } from 'react';
import { toast } from 'react-toastify';
import { Download } from 'lucide-react';
import { reportsApi } from '../../api/reportsApi';
import { financeApi } from '../../api/financeApi';
import { useApi } from '../../hooks/useApi';
import { extractApiError, formatAssistanceValue, formatDateAr, triggerBlobDownload } from '../../utils/formatters';
import DataTable from '../../components/DataTable';
import StatusBadge from '../../components/StatusBadge';

export default function DistributorHistoryPage() {
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useApi(() => reportsApi.getDistributions({ page, limit: 20 }), [page]);
  const { data: receipts, loading: recLoading, reload: reloadReceipts } = useApi(() => financeApi.listReceipts({}), []);

  const handleDownload = async (receipt) => {
    try {
      const blob = await financeApi.downloadReceiptPdf(receipt.id || receipt._id);
      triggerBlobDownload(blob, `${receipt.receiptNumber}.pdf`);
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  return (
    <div className="d-flex flex-column gap-3">
      <div>
        <h1 className="h4 fw-bold mb-1">سجل التوزيع</h1>
        <p className="small text-muted mb-0">متابعة جميع عمليات الصرف التي قمت بتنفيذها وإيصالاتها المعتمدة</p>
      </div>

      <div className="amana-card">
        <div className="amana-card-header">
          <h2 className="h6 fw-bold mb-0">العمليات المنفذة</h2>
        </div>
        <div className="amana-card-body p-0">
          <DataTable
            loading={loading}
            error={error}
            onRetry={reload}
            rows={data?.items || []}
            pagination={data?.pagination}
            onPageChange={setPage}
            columns={[
              { key: 'reference', label: 'المرجع', render: (r) => <span className="tabular-nums small">{r.reference}</span> },
              { key: 'beneficiaryName', label: 'المستفيد', render: (r) => <span className="fw-bold">{r.beneficiaryName}</span> },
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
              { key: 'date', label: 'التاريخ', render: (r) => <span className="small text-muted">{formatDateAr(r.date || r.createdAt)}</span> },
            ]}
          />
        </div>
      </div>

      <div className="amana-card">
        <div className="amana-card-header">
          <h2 className="h6 fw-bold mb-0">الإيصالات الإلكترونية الصادرة</h2>
        </div>
        <div className="amana-card-body p-0">
          <DataTable
            loading={recLoading}
            onRetry={reloadReceipts}
            rows={receipts || []}
            columns={[
              { key: 'receiptNumber', label: 'رقم الإيصال', render: (r) => <span className="tabular-nums fw-semibold">{r.receiptNumber}</span> },
              { key: 'beneficiaryName', label: 'المستفيد' },
              {
                key: 'amount',
                label: 'القيمة / الكمية',
                render: (r) => (
                  <span className="tabular-nums">
                    {formatAssistanceValue({ amount: r.amount, quantity: r.quantity, unitType: r.unitType, unitLabel: r.unitLabel })}
                  </span>
                ),
              },
              { key: 'issuedAt', label: 'التاريخ', render: (r) => <span className="small text-muted">{formatDateAr(r.issuedAt)}</span> },
              {
                key: 'pdf',
                label: 'PDF',
                render: (r) => (
                  <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => handleDownload(r)}>
                    <Download size={14} className="ms-1" /> تحميل
                  </button>
                ),
              },
            ]}
          />
        </div>
      </div>
    </div>
  );
}
