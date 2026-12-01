import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { KeyRound, ArrowRight, CheckCircle2 } from 'lucide-react';
import BrandLogo from '../../assets/BrandLogo';
import { authApi } from '../../api/authApi';
import { extractApiError } from '../../utils/formatters';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [submittedMsg, setSubmittedMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await authApi.requestPasswordReset(email.trim());
      const msg =
        res.message ||
        'إذا كان البريد الإلكتروني مسجلاً لدينا، فقد تم إرسال رابط إعادة تعيين كلمة المرور إلى بريدك الإلكتروني.';
      setSubmittedMsg(msg);
      toast.success(msg);
    } catch (err) {
      toast.error(extractApiError(err, 'تعذر إرسال رسالة استعادة كلمة المرور عبر البريد الإلكتروني'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-vh-100 d-flex align-items-center justify-content-center p-3" style={{ background: '#f2f5f9' }}>
      <div className="amana-card w-100" style={{ maxWidth: 460 }}>
        <div className="amana-card-body p-4 p-md-5">
          <div className="d-flex align-items-center gap-3 mb-4">
            <BrandLogo size={40} />
            <div>
              <h1 className="h5 fw-bold mb-0">استعادة كلمة المرور</h1>
              <div className="small text-muted">أمانة — إدارة التبرعات والزكاة</div>
            </div>
          </div>

          {submittedMsg ? (
            <div className="alert alert-success small d-flex flex-column gap-2">
              <div className="d-flex align-items-start gap-2">
                <CheckCircle2 size={18} className="flex-shrink-0 mt-1" />
                <div>{submittedMsg}</div>
              </div>
              <div className="text-muted">يرجى فحص صندوق الوارد أو الرسائل غير المرغوب فيها وفتح رابط الاستعادة.</div>
              <div className="d-flex gap-2 mt-2">
                <Link to={`/reset-password${email ? `?email=${encodeURIComponent(email)}` : ''}`} className="btn btn-sm amana-btn-primary">
                  لدي رمز الاستعادة بالفعل
                </Link>
                <Link to="/login" className="btn btn-sm btn-light border">
                  العودة لتسجيل الدخول
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              <p className="small text-muted mb-3">
                أدخل البريد الإلكتروني المسجل في النظام لإرسال رابط آمن لإعادة تعيين كلمة المرور.
              </p>
              <div className="mb-4">
                <label className="form-label small fw-semibold">البريد الإلكتروني</label>
                <input
                  type="email"
                  required
                  className="form-control"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <button type="submit" className="btn amana-btn-primary w-100 py-2 d-flex align-items-center justify-content-center gap-2" disabled={busy}>
                <KeyRound size={16} />
                <span>{busy ? 'جاري الإرسال...' : 'إرسال رابط استعادة كلمة المرور'}</span>
              </button>
              <div className="text-center mt-3">
                <Link to="/login" className="small text-decoration-none d-inline-flex align-items-center gap-1">
                  <ArrowRight size={14} /> العودة إلى تسجيل الدخول
                </Link>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
