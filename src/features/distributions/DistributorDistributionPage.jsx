import React, { useState } from 'react';
import { toast } from 'react-toastify';
import { HandCoins, ShieldCheck, CheckCircle2, AlertCircle, Download, Printer, RefreshCw, Clock } from 'lucide-react';
import { financeApi } from '../../api/financeApi';
import {
  extractApiError,
  formatArrayLabels,
  formatAssistanceValue,
  formatDisplayValue,
  triggerBlobDownload,
} from '../../utils/formatters';
import ManualBeneficiarySearch from '../../components/ManualBeneficiarySearch';
import StatusBadge from '../../components/StatusBadge';

function createSessionIdempotencyKey(disbursementId) {
  return `handover-${disbursementId}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export default function DistributorDistributionPage() {
  const [selectedPerson, setSelectedPerson] = useState(null);
  const [context, setContext] = useState(null);
  const [loadingCtx, setLoadingCtx] = useState(false);

  const [activeSession, setActiveSession] = useState(null); // { disbursement, verification }
  const [handoverIdemKey, setHandoverIdemKey] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [qrInput, setQrInput] = useState('');
  const [verifiedNow, setVerifiedNow] = useState(false);
  const [handoverNotes, setHandoverNotes] = useState('');
  const [completedReceipt, setCompletedReceipt] = useState(null);
  const [awaitingApprovalMsg, setAwaitingApprovalMsg] = useState('');

  const [failTargetItem, setFailTargetItem] = useState(null);
  const [failReason, setFailReason] = useState('المستفيد غير متواجد في العنوان');
  const [busy, setBusy] = useState(false);

  const handleSelectBeneficiary = async (person) => {
    setSelectedPerson(person);
    setActiveSession(null);
    setCompletedReceipt(null);
    setAwaitingApprovalMsg('');
    setVerifiedNow(false);
    setOtpInput('');
    setQrInput('');
    setHandoverNotes('');
    setLoadingCtx(true);
    try {
      const ctx = await financeApi.getDistributionContext(person.id);
      setContext(ctx);
    } catch (err) {
      setContext(null);
      toast.error(extractApiError(err));
    } finally {
      setLoadingCtx(false);
    }
  };

  const handleStart = async (assignmentItem) => {
    setBusy(true);
    setCompletedReceipt(null);
    setAwaitingApprovalMsg('');
    try {
      const res = await financeApi.startDisbursement(assignmentItem.assignmentItemId);
      setActiveSession(res.data);
      setHandoverIdemKey(createSessionIdempotencyKey(res.data.disbursement.id));
      setVerifiedNow(res.data.verification?.verified === true || res.data.disbursement?.verificationMethod === 'NONE');
      setOtpInput('');
      setQrInput(res.data.verification?.qrToken || '');
      toast.info('تم بدء إجراءات التسليم');
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleResumeActive = (item) => {
    if (!item.activeDisbursement) return;
    const dsb = item.activeDisbursement;
    const ver = dsb.verification || {
      method: dsb.verificationMethod,
      verified: dsb.verificationMethod === 'NONE',
    };
    setCompletedReceipt(null);
    setAwaitingApprovalMsg('');
    setActiveSession({
      disbursement: {
        id: dsb.id,
        reference: dsb.reference,
        status: dsb.status,
        amount: item.approvedAmount,
        quantity: item.approvedQuantity,
        unitType: item.unitType,
        unitLabel: item.unitLabel,
        assistanceType: item.assistanceType,
        verificationMethod: dsb.verificationMethod,
      },
      verification: ver,
    });
    setHandoverIdemKey(createSessionIdempotencyKey(dsb.id));
    setVerifiedNow(ver.verified === true || dsb.verificationMethod === 'NONE');
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (!activeSession) return;
    setBusy(true);
    try {
      await financeApi.verifyOtp(activeSession.disbursement.id, otpInput.trim());
      setVerifiedNow(true);
      toast.success('تم التحقق من رمز OTP بنجاح');
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleResendOtp = async () => {
    if (!activeSession) return;
    setBusy(true);
    try {
      await financeApi.resendOtp(activeSession.disbursement.id);
      toast.success('تم إعادة إرسال رمز التحقق بنجاح');
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyQr = async (e) => {
    e.preventDefault();
    if (!activeSession) return;
    setBusy(true);
    try {
      await financeApi.verifyQr(activeSession.disbursement.id, qrInput.trim());
      setVerifiedNow(true);
      toast.success('تم التحقق من رمز QR بنجاح');
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmHandover = async () => {
    if (!activeSession || busy) return;
    setBusy(true);
    try {
      const res = await financeApi.confirmHandover(activeSession.disbursement.id, {
        physicalHandoverConfirmed: true,
        idempotencyKey: handoverIdemKey || createSessionIdempotencyKey(activeSession.disbursement.id),
        notes: handoverNotes.trim(),
      });
      toast.success(res.message || 'تم إتمام التسليم بنجاح');
      if (res.data?.awaitingApproval) {
        setAwaitingApprovalMsg('تم تسجيل التسليم ورفعه لمراجعة وموافقة الإدارة لإصدار الإيصال النهائي.');
        setCompletedReceipt(null);
      } else {
        setCompletedReceipt(res.data?.receipt || null);
      }
      setActiveSession(null);
      setHandoverNotes('');
      if (selectedPerson) {
        try {
          const refreshed = await financeApi.getDistributionContext(selectedPerson.id);
          setContext(refreshed);
        } catch {
          setContext(null);
        }
      }
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleRecordFailure = async (e) => {
    e.preventDefault();
    if (!failTargetItem || busy) return;
    setBusy(true);
    try {
      await financeApi.recordFailedAttempt(failTargetItem.assignmentItemId, {
        failureReason: failReason.trim(),
      });
      toast.info('تم تسجيل تعذر التسليم دون أي خصم مالي');
      setFailTargetItem(null);
      setActiveSession(null);
      if (selectedPerson) {
        try {
          const refreshed = await financeApi.getDistributionContext(selectedPerson.id);
          setContext(refreshed);
        } catch {
          setContext(null);
        }
      }
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadReceipt = async (receipt) => {
    try {
      const blob = await financeApi.downloadReceiptPdf(receipt.id || receipt._id);
      triggerBlobDownload(blob, `${receipt.receiptNumber}.pdf`);
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const beneficiaryClassificationText = context?.beneficiary
    ? formatDisplayValue(context.beneficiary.classificationSummaryAr, '') ||
      formatArrayLabels(context.beneficiary.conditionLabels || context.beneficiary.conditions, ' • ')
    : '';

  return (
    <div className="d-flex flex-column gap-3">
      <div>
        <h1 className="h4 fw-bold mb-1">صرف المساعدات للمستفيدين</h1>
        <p className="small text-muted mb-0">
          ابحث بالاسم يدوياً واضغط «بحث» ثم اختر المستفيد لإتمام عملية التسليم.
        </p>
      </div>

      <ManualBeneficiarySearch
        selectedBeneficiary={selectedPerson}
        onSelectBeneficiary={handleSelectBeneficiary}
      />

      {loadingCtx && (
        <div className="amana-card p-4 text-center small text-muted">
          <span className="spinner-border spinner-border-sm ms-2" />
          جاري تحميل بيانات الصرف المكلف بها...
        </div>
      )}

      {!loadingCtx && context && (
        <div className="amana-card">
          <div className="amana-card-header">
            <div>
              <div className="fw-bold text-dark">{context.beneficiary?.fullName}</div>
              {beneficiaryClassificationText && beneficiaryClassificationText !== '—' && (
                <div className="small text-muted">{beneficiaryClassificationText}</div>
              )}
            </div>
            <span className="small text-muted">مهام الصرف المكلف بها</span>
          </div>
          <div className="amana-card-body d-flex flex-column gap-3">
            {(context.assignments || []).map((item) => (
              <div key={item.assignmentItemId} className="border rounded-3 p-3 bg-light">
                <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-2">
                  <div>
                    <div className="fw-bold text-dark">{item.assistanceTypeLabelAr}</div>
                    <div className="small text-muted">
                      مرجع التكليف: <span className="tabular-nums">{item.assignmentReference}</span>
                    </div>
                  </div>
                  <div className="text-end">
                    <div className="h5 fw-bold text-primary tabular-nums mb-0">
                      {formatAssistanceValue({
                        amount: item.approvedAmount,
                        quantity: item.approvedQuantity,
                        unitType: item.unitType,
                        unitLabel: item.unitLabel,
                      })}
                    </div>
                    <div className="small text-muted tabular-nums">
                      رصيد عهدتك المتاح:{' '}
                      {formatAssistanceValue({
                        amount: item.custodyAvailable,
                        quantity: item.custodyAvailable,
                        unitType: item.unitType,
                        unitLabel: item.unitLabel,
                      })}
                    </div>
                  </div>
                </div>

                <div className="small text-muted mb-3">
                  التحقق المطلوب: <strong>{item.verificationPolicy?.method}</strong> ({item.verificationPolicy?.reason})
                </div>

                <div className="d-flex flex-wrap gap-2">
                  {item.activeDisbursement && item.activeDisbursement.status === 'IN_PROGRESS' && (
                    <button
                      type="button"
                      className="btn btn-outline-primary"
                      disabled={busy}
                      onClick={() => handleResumeActive(item)}
                    >
                      <Clock size={16} className="ms-1" />
                      استكمال الجلسة المفتوحة ({item.activeDisbursement.reference})
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn amana-btn-primary"
                    disabled={busy}
                    onClick={() => handleStart(item)}
                  >
                    <HandCoins size={16} className="ms-1" />
                    {item.activeDisbursement ? 'بدء جلسة تسليم جديدة' : 'بدء تسليم المساعدة'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline-warning"
                    disabled={busy}
                    onClick={() => setFailTargetItem(item)}
                  >
                    <AlertCircle size={16} className="ms-1" />
                    تعذر التسليم
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeSession && (
        <div className="amana-card border-primary">
          <div className="amana-card-header bg-light">
            <h2 className="h6 fw-bold mb-0 d-flex align-items-center gap-2">
              <ShieldCheck size={18} className="text-primary" />
              خطوات إتمام الصرف ({activeSession.disbursement.reference})
            </h2>
            <span className="tabular-nums fw-bold text-primary">
              {formatAssistanceValue({
                amount: activeSession.disbursement.amount,
                quantity: activeSession.disbursement.quantity,
                unitType: activeSession.disbursement.unitType,
                unitLabel: activeSession.disbursement.unitLabel,
              })}
            </span>
          </div>
          <div className="amana-card-body">
            {activeSession.verification.method === 'OTP' && !verifiedNow && (
              <form onSubmit={handleVerifyOtp} className="mb-3">
                <div className="alert alert-info small">
                  تم إرسال رمز التحقق (OTP) إلى هاتف المستفيد المسجل. أدخل الرمز لتأكيد الحضور.
                </div>
                <div className="d-flex gap-2 flex-wrap">
                  <input
                    type="text"
                    required
                    className="form-control tabular-nums w-auto flex-grow-1"
                    placeholder="أدخل رمز OTP المكون من 6 أرقام..."
                    value={otpInput}
                    onChange={(e) => setOtpInput(e.target.value)}
                  />
                  <button type="submit" className="btn amana-btn-primary" disabled={busy}>
                    تحقق من الرمز
                  </button>
                  <button type="button" className="btn btn-outline-secondary" disabled={busy} onClick={handleResendOtp}>
                    <RefreshCw size={14} className="ms-1" /> إعادة إرسال
                  </button>
                </div>
              </form>
            )}

            {activeSession.verification.method === 'QR_CODE' && !verifiedNow && (
              <form onSubmit={handleVerifyQr} className="mb-3">
                <div className="alert alert-info small">
                  تحقق عبر رمز الاستجابة السريعة (QR Token) الخاص بالعملية:
                </div>
                <div className="d-flex gap-2 flex-wrap">
                  <input
                    type="text"
                    required
                    className="form-control tabular-nums flex-grow-1"
                    placeholder="أدخل أو امسح رمز QR..."
                    value={qrInput}
                    onChange={(e) => setQrInput(e.target.value)}
                  />
                  <button type="submit" className="btn amana-btn-primary" disabled={busy}>
                    تأكيد QR
                  </button>
                </div>
              </form>
            )}

            {verifiedNow && (
              <div className="d-flex flex-column gap-3">
                <div className="alert alert-success small mb-0 d-flex align-items-center gap-2">
                  <CheckCircle2 size={16} />
                  <span>
                    {activeSession.verification.method === 'NONE'
                      ? 'وضع التسليم المباشر مفعل — يرجى تأكيد تسليم المساعدة يداً بيد للمستفيد.'
                      : 'تم التحقق بنجاح! يمكنك الآن تأكيد التسليم الفعلي يداً بيد للمستفيد.'}
                  </span>
                </div>
                <div>
                  <label className="form-label small fw-semibold">ملاحظات التسليم (اختياري)</label>
                  <input
                    type="text"
                    className="form-control"
                    value={handoverNotes}
                    onChange={(e) => setHandoverNotes(e.target.value)}
                  />
                </div>
                <button type="button" className="btn btn-success btn-lg w-100" disabled={busy} onClick={handleConfirmHandover}>
                  {busy ? 'جاري اعتماد الصرف...' : 'تأكيد التسليم الفعلي وإصدار الإيصال'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {awaitingApprovalMsg && (
        <div className="alert alert-warning d-flex align-items-center gap-2 mb-0">
          <Clock size={18} />
          <span>{awaitingApprovalMsg}</span>
        </div>
      )}

      {completedReceipt && (
        <div className="amana-card border-success">
          <div className="amana-card-body">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <span className="fw-bold text-success d-flex align-items-center gap-2">
                <CheckCircle2 size={18} /> تم صرف المساعدة بنجاح
              </span>
              <StatusBadge customLabel="إيصال إلكتروني معتمد" customTone="success" />
            </div>
            <div className="small text-muted mb-3">
              رقم الإيصال: <strong className="tabular-nums text-dark">{completedReceipt.receiptNumber}</strong> — القيمة:{' '}
              <strong className="tabular-nums text-dark">
                {formatAssistanceValue({
                  amount: completedReceipt.amount,
                  quantity: completedReceipt.quantity,
                  unitType: completedReceipt.unitType,
                  unitLabel: completedReceipt.unitLabel,
                })}
              </strong>
            </div>
            <div className="d-flex gap-2">
              <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => handleDownloadReceipt(completedReceipt)}>
                <Download size={14} className="ms-1" /> تحميل الإيصال PDF
              </button>
              <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => window.print()}>
                <Printer size={14} className="ms-1" /> طباعة
              </button>
            </div>
          </div>
        </div>
      )}

      {failTargetItem && (
        <div className="modal d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(15, 23, 42, 0.5)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <form className="modal-content" onSubmit={handleRecordFailure}>
              <div className="modal-header">
                <h5 className="modal-title fw-bold">تسجيل تعذر التسليم</h5>
                <button type="button" className="btn-close" onClick={() => setFailTargetItem(null)} />
              </div>
              <div className="modal-body">
                <label className="form-label small fw-semibold">سبب عدم التمكن من التسليم</label>
                <input
                  type="text"
                  required
                  className="form-control"
                  value={failReason}
                  onChange={(e) => setFailReason(e.target.value)}
                />
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-light border" onClick={() => setFailTargetItem(null)}>إلغاء</button>
                <button type="submit" className="btn btn-warning" disabled={busy}>حفظ المحاولة</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
