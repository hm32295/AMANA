import React, { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { Save } from 'lucide-react';
import { authApi } from '../../api/authApi';
import { useApi } from '../../hooks/useApi';
import { VERIFICATION_MODES } from '../../constants/amana';
import { extractApiError } from '../../utils/formatters';
import PageHeader from '../../components/PageHeader';
import { LoadingState, ErrorState } from '../../components/FeedbackStates';

export default function VerificationSettingsPage() {
  const { data: settings, loading, error, reload } = useApi(() => authApi.getSettings(), []);
  const [verPolicy, setVerPolicy] = useState({ defaultVerificationMethod: 'OTP', requireAdminApprovalForUnverified: false });
  const [subPolicy, setSubPolicy] = useState({ allowDistributorSupportingDocs: true, requireNationalIdInDistributorSubmission: false });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (settings?.verification_policy) {
      setVerPolicy({
        defaultVerificationMethod: settings.verification_policy.defaultVerificationMethod || 'OTP',
        requireAdminApprovalForUnverified: Boolean(settings.verification_policy.requireAdminApprovalForUnverified),
      });
    }
    if (settings?.distributor_submission_policy) {
      setSubPolicy({
        allowDistributorSupportingDocs: Boolean(settings.distributor_submission_policy.allowDistributorSupportingDocs),
        requireNationalIdInDistributorSubmission: Boolean(settings.distributor_submission_policy.requireNationalIdInDistributorSubmission),
      });
    }
  }, [settings]);

  const handleSaveVerification = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await authApi.updateVerificationPolicy(verPolicy);
      toast.success('تم تحديث سياسة التحقق عند الصرف بنجاح');
      reload();
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSubmissionPolicy = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await authApi.updateDistributorSubmissionPolicy(subPolicy);
      toast.success('تم تحديث ضوابط تسجيل المستفيدين للمناديب بنجاح');
      reload();
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader title="إعدادات السياسات والتحقق" subtitle="تهيئة سياسة التحقق الافتراضية عند الصرف وضوابط تسجيل المناديب للمستفيدين" />

      {loading && <LoadingState />}
      {!loading && error && <ErrorState message={error} onRetry={reload} />}

      {!loading && !error && (
        <div className="row g-4">
          <div className="col-12 col-lg-6">
            <form className="amana-card h-100" onSubmit={handleSaveVerification}>
              <div className="amana-card-header">
                <h2 className="h6 fw-bold mb-0">سياسة التحقق عند تسليم المساعدة</h2>
              </div>
              <div className="amana-card-body">
                <div className="mb-3">
                  <label className="form-label small fw-semibold">طريقة التحقق الافتراضية على مستوى النظام</label>
                  <select
                    className="form-select"
                    value={verPolicy.defaultVerificationMethod}
                    onChange={(e) => setVerPolicy({ ...verPolicy, defaultVerificationMethod: e.target.value })}
                  >
                    {VERIFICATION_MODES.map((m) => (
                      <option key={m.key} value={m.key}>{m.labelAr}</option>
                    ))}
                  </select>
                </div>

                <div className="form-check mb-4">
                  <input
                    id="req-approval-unverified"
                    type="checkbox"
                    className="form-check-input"
                    checked={verPolicy.requireAdminApprovalForUnverified}
                    onChange={(e) => setVerPolicy({ ...verPolicy, requireAdminApprovalForUnverified: e.target.checked })}
                  />
                  <label htmlFor="req-approval-unverified" className="form-check-label small">
                    إلزام موافقة الإدارة عند استخدام وضع «بدون تحقق إلكتروني» (NONE)
                  </label>
                </div>

                <button type="submit" className="btn amana-btn-primary" disabled={saving}>
                  <Save size={15} className="ms-1" /> حفظ سياسة التحقق
                </button>
              </div>
            </form>
          </div>

          <div className="col-12 col-lg-6">
            <form className="amana-card h-100" onSubmit={handleSaveSubmissionPolicy}>
              <div className="amana-card-header">
                <h2 className="h6 fw-bold mb-0">ضوابط تسجيل المستفيدين من قِبل المناديب</h2>
              </div>
              <div className="amana-card-body">
                <div className="form-check mb-3">
                  <input
                    id="allow-docs"
                    type="checkbox"
                    className="form-check-input"
                    checked={subPolicy.allowDistributorSupportingDocs}
                    onChange={(e) => setSubPolicy({ ...subPolicy, allowDistributorSupportingDocs: e.target.checked })}
                  />
                  <label htmlFor="allow-docs" className="form-check-label small">
                    السماح للمندوب برفع مستندات وصور مؤيدة مع طلب تسجيل المستفيد
                  </label>
                </div>

                <div className="form-check mb-4">
                  <input
                    id="req-nid"
                    type="checkbox"
                    className="form-check-input"
                    checked={subPolicy.requireNationalIdInDistributorSubmission}
                    onChange={(e) => setSubPolicy({ ...subPolicy, requireNationalIdInDistributorSubmission: e.target.checked })}
                  />
                  <label htmlFor="req-nid" className="form-check-label small">
                    إلزام إدخال الرقم القومي عند تسجيل مستفيد جديد بواسطة المندوب
                  </label>
                </div>

                <button type="submit" className="btn amana-btn-secondary" disabled={saving}>
                  <Save size={15} className="ms-1" /> حفظ ضوابط التسجيل
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
