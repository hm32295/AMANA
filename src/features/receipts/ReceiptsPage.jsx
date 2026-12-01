import React, { useState } from 'react';
import { toast } from 'react-toastify';
import { Download, Printer, Search, CheckCircle } from 'lucide-react';
import { financeApi } from '../../api/financeApi';
import { useApi } from '../../hooks/useApi';
import { extractApiError, formatAssistanceValue, formatDateAr, triggerBlobDownload } from '../../utils/formatters';
import PageHeader from '../../components/PageHeader';
import DataTable from '../../components/DataTable';
import StatusBadge from '../../components/StatusBadge';

export default function ReceiptsPage() {
  const [searchQ, setSearchQ] = useState('');
  const [verifiedReceipt, setVerifiedReceipt] = useState(null);
  const { data: receipts, loading, error, reload } = useApi(() => financeApi.listReceipts({ q: searchQ }), [searchQ]);

  const handleDownloadPdf = async (receipt) => {
    try {
      const blob = await financeApi.downloadReceiptPdf(receipt.id || receipt._id);
      triggerBlobDownload(blob, `${receipt.receiptNumber}.pdf`);
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const handleVerifyRef = async (e) => {
    e.preventDefault();
    if (!searchQ.trim()) return;
    try {
      const found = await financeApi.verifyReceiptByRef(searchQ.trim());
      setVerifiedReceipt(found);
      toast.success('تم التحقق من صحة الإيصال');
    } catch (err) {
      setVerifiedReceipt(null);
      toast.error(extractApiError(err, 'الإيصال غير موجود'));
    }
  };

  const columns = [
    { key: 'receiptNumber', label: 'رقم الإيصال', render: (r) => <span className="tabular-nums fw-bold">{r.receiptNumber}</span> },
    { key: 'transactionReference', label: 'مرجع العملية', render: (r) => <span className="tabular-nums small text-muted">{r.transactionReference}</span> },
    { key: 'beneficiaryName', label: 'المستفيد', render: (r) => <span className="fw-bold">{r.beneficiaryName}</span> },
    { key: 'distributorName', label: 'المندوب' },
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
    { key: 'verificationMethod', label: 'التحقق' },
    {
      key: 'status',
      label: 'الحالة',
      render: (r) => (
        <StatusBadge
          customLabel={r.status === 'active' ? 'صالح ومعتمد' : 'معكوس / ملغي'}
          customTone={r.status === 'active' ? 'success' : 'danger'}
        />
      ),
    },
    { key: 'issuedAt', label: 'تاريخ الإصدار', render: (r) => <span className="small text-muted">{formatDateAr(r.issuedAt)}</span> },
    {
      key: 'actions',
      label: 'تحميل',
      render: (r) => (
        <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => handleDownloadPdf(r)}>
          <Download size={14} className="ms-1" /> PDF
        </button>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="الإيصالات الإلكترونية والتحقق"
        subtitle="إصدار وتحميل وطباعة إيصالات الصرف المعتمدة والتحقق برقم الإيصال أو مرجع العملية"
        actions={
          <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => window.print()}>
            <Printer size={15} className="ms-1" /> طباعة
          </button>
        }
      />

      <div className="amana-card mb-3 no-print">
        <div className="amana-card-body">
          <form onSubmit={handleVerifyRef} className="d-flex gap-2 flex-wrap">
            <input
              type="text"
              className="form-control flex-grow-1"
              placeholder="ابحث أو تحقق برقم الإيصال (RCP-...) أو مرجع العملية (DSB-...)..."
              value={searchQ}
              onChange={(e) => setSearchQ(e.target.value)}
            />
            <button type="submit" className="btn amana-btn-primary">
              <Search size={15} className="ms-1" /> تحقق بالمرجع
            </button>
          </form>

          {verifiedReceipt && (
            <div className="alert alert-success mt-3 mb-0 small d-flex justify-content-between align-items-center flex-wrap gap-2">
              <div>
                <CheckCircle size={16} className="ms-1" />
                <strong>إيصال صحيح:</strong> {verifiedReceipt.receiptNumber} — المستفيد: {verifiedReceipt.beneficiaryName} — القيمة:{' '}
                <strong className="tabular-nums">
                  {formatAssistanceValue({
                    amount: verifiedReceipt.amount,
                    quantity: verifiedReceipt.quantity,
                    unitType: verifiedReceipt.unitType,
                    unitLabel: verifiedReceipt.unitLabel,
                  })}
                </strong>
              </div>
              <button type="button" className="btn btn-sm btn-success" onClick={() => handleDownloadPdf(verifiedReceipt)}>
                تحميل PDF
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="amana-card">
        <div className="amana-card-body p-0">
          <DataTable columns={columns} rows={receipts || []} loading={loading} error={error} onRetry={reload} />
        </div>
      </div>
    </div>
  );
}
