import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { MailCheck, CheckCircle2, AlertTriangle, RefreshCw } from 'lucide-react';
import BrandLogo from '../../assets/BrandLogo';
import { authApi } from '../../api/authApi';
import { extractApiError } from '../../utils/formatters';

export default function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const [email, setEmail] = useState(searchParams.get('email') || '');
  const [token, setToken] = useState(searchParams.get('token') || '');
  const [status, setStatus] = useState('idle'); // 'idle' | 'verifying' | 'success' | 'error'
  const [message, setMessage] = useState('');
  const [resending, setResending] = useState(false);

  const runVerify = async (targetEmail, targetToken) => {
    setStatus('verifying');
    setMessage('');
    try {
      const res = await authApi.verifyEmail({
        email: targetEmail.trim(),
        token: targetToken.trim(),
      });
      setStatus('success');
      setMessage(res.message || 'تم تأكيد البريد الإلكتروني بنجاح. الحساب جاهز أو بانتظار التفعيل من مدير النظام.');
    } catch (err) {
      setStatus('error');
      setMessage(extractApiError(err, 'رابط التحقق غير صالح أو منتهي الصلاحية'));
    }
  };

  useEffect(() => {
    const qEmail = searchParams.get('email');
    const qToken = searchParams.get('token');
    if (qEmail && qToken) {
      runVerify(qEmail, qToken);
    }
  }, [searchParams]);

  const handleManualVerify = (e) => {
    e.preventDefault();
    if (!email || !token) return;
    runVerify(email, token);
  };

  const handleResend = async () => {
    if (!email.trim()) {
      toast.error('أدخل البريد الإلكتروني لإعادة إرسال رسالة التحقق');
      return;
    }
    setResending(true);
    try {
      const res = await authApi.resendVerification({ email: email.trim() });
      toast.success(res.message || 'تم إرسال رابط تأكيد جديد إلى البريد الإلكتروني');
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="min-vh-100 d-flex align-items-center justify-content-center p-3" style={{ background: '#f2f5f9' }}>
      <div className="amana-card w-100" style={{ maxWidth: 480 }}>
        <div className="amana-card-body p-4 p-md-5">
          <div className="d-flex align-items-center gap-3 mb-4">
            <BrandLogo size={40} />
            <div>
              <h1 className="h5 fw-bold mb-0">تأكيد البريد الإلكتروني</h1>
              <div className="small text-muted">تفعيل حسابات المشرفين في منظومة أمانة</div>
            </div>
          </div>

          {status === 'verifying' && (
            <div className="text-center py-4">
              <div className="spinner-border text-primary mb-2" />
              <div className="small text-muted">جاري التحقق من البريد الإلكتروني...</div>
            </div>
          )}

          {status === 'success' && (
            <div className="alert alert-success small">
              <div className="d-flex align-items-center gap-2 fw-bold mb-2">
                <CheckCircle2 size={18} /> {message}
              </div>
              <Link to="/login" className="btn btn-sm amana-btn-primary mt-2">
                الانتقال إلى تسجيل الدخول
              </Link>
            </div>
          )}

          {status === 'error' && (
            <div className="alert alert-danger small d-flex align-items-start gap-2 mb-3">
              <AlertTriangle size={18} className="flex-shrink-0 mt-1" />
              <div>{message}</div>
            </div>
          )}

          {status !== 'success' && status !== 'verifying' && (
            <form onSubmit={handleManualVerify}>
              <div className="mb-3">
                <label className="form-label small fw-semibold">البريد الإلكتروني</label>
                <input
                  type="email"
                  required
                  className="form-control"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div className="mb-4">
                <label className="form-label small fw-semibold">رمز التحقق (Token)</label>
                <input
                  type="text"
                  required
                  className="form-control tabular-nums"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                />
              </div>
              <div className="d-flex flex-column gap-2">
                <button type="submit" className="btn amana-btn-primary d-flex align-items-center justify-content-center gap-2">
                  <MailCheck size={16} /> تأكيد البريد الإلكتروني
                </button>
                <button
                  type="button"
                  className="btn btn-light border d-flex align-items-center justify-content-center gap-2"
                  onClick={handleResend}
                  disabled={resending}
                >
                  <RefreshCw size={15} /> {resending ? 'جاري الإرسال...' : 'إعادة إرسال رابط التحقق'}
                </button>
              </div>
              <div className="text-center mt-3">
                <Link to="/login" className="small text-decoration-none">
                  العودة لتسجيل الدخول
                </Link>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
