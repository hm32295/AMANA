import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Formik, Form, Field, ErrorMessage } from 'formik';
import * as Yup from 'yup';
import { toast } from 'react-toastify';
import { LockKeyhole, CheckCircle2 } from 'lucide-react';
import BrandLogo from '../../assets/BrandLogo';
import { authApi } from '../../api/authApi';
import { extractApiError } from '../../utils/formatters';

const schema = Yup.object({
  email: Yup.string().email('يرجى إدخال بريد إلكتروني صحيح').required('البريد الإلكتروني مطلوب'),
  resetToken: Yup.string().min(6, 'رمز الاستعادة غير صالح').required('رمز الاستعادة مطلوب'),
  newPassword: Yup.string().min(8, 'كلمة المرور يجب أن تكون 8 أحرف على الأقل').required('كلمة المرور الجديدة مطلوبة'),
  confirmPassword: Yup.string()
    .oneOf([Yup.ref('newPassword')], 'كلمتا المرور غير متطابقتين')
    .required('تأكيد كلمة المرور مطلوب'),
});

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [done, setDone] = useState(false);

  const initialEmail = searchParams.get('email') || '';
  const initialToken = searchParams.get('token') || '';

  return (
    <div className="min-vh-100 d-flex align-items-center justify-content-center p-3" style={{ background: '#f2f5f9' }}>
      <div className="amana-card w-100" style={{ maxWidth: 460 }}>
        <div className="amana-card-body p-4 p-md-5">
          <div className="d-flex align-items-center gap-3 mb-4">
            <BrandLogo size={40} />
            <div>
              <h1 className="h5 fw-bold mb-0">إعادة تعيين كلمة المرور</h1>
              <div className="small text-muted">أمانة — نظام التبرعات والمساعدات</div>
            </div>
          </div>

          {done ? (
            <div className="alert alert-success small">
              <div className="d-flex align-items-center gap-2 fw-bold mb-2">
                <CheckCircle2 size={18} /> تم تحديث كلمة المرور بنجاح
              </div>
              <p className="mb-3">تم إنهاء جميع الجلسات السابقة لحمايتك. يمكنك الآن تسجيل الدخول بكلمة المرور الجديدة.</p>
              <Link to="/login" className="btn amana-btn-primary w-100">
                الانتقال إلى تسجيل الدخول
              </Link>
            </div>
          ) : (
            <Formik
              initialValues={{
                email: initialEmail,
                resetToken: initialToken,
                newPassword: '',
                confirmPassword: '',
              }}
              validationSchema={schema}
              onSubmit={async (values, { setSubmitting }) => {
                try {
                  await authApi.resetPassword({
                    email: values.email.trim(),
                    resetToken: values.resetToken.trim(),
                    newPassword: values.newPassword,
                  });
                  toast.success('تم إعادة تعيين كلمة المرور بنجاح');
                  setDone(true);
                  setTimeout(() => navigate('/login', { replace: true }), 1800);
                } catch (err) {
                  toast.error(extractApiError(err, 'الرابط منتهي الصلاحية أو غير صالح'));
                } finally {
                  setSubmitting(false);
                }
              }}
            >
              {({ isSubmitting }) => (
                <Form>
                  <div className="mb-3">
                    <label className="form-label small fw-semibold">البريد الإلكتروني</label>
                    <Field name="email" type="email" className="form-control" />
                    <ErrorMessage name="email" component="div" className="text-danger small mt-1" />
                  </div>
                  <div className="mb-3">
                    <label className="form-label small fw-semibold">رمز الاستعادة (Token)</label>
                    <Field name="resetToken" className="form-control tabular-nums" />
                    <ErrorMessage name="resetToken" component="div" className="text-danger small mt-1" />
                  </div>
                  <div className="mb-3">
                    <label className="form-label small fw-semibold">كلمة المرور الجديدة (8 أحرف على الأقل)</label>
                    <Field name="newPassword" type="password" className="form-control" />
                    <ErrorMessage name="newPassword" component="div" className="text-danger small mt-1" />
                  </div>
                  <div className="mb-4">
                    <label className="form-label small fw-semibold">تأكيد كلمة المرور الجديدة</label>
                    <Field name="confirmPassword" type="password" className="form-control" />
                    <ErrorMessage name="confirmPassword" component="div" className="text-danger small mt-1" />
                  </div>
                  <button
                    type="submit"
                    className="btn amana-btn-primary w-100 py-2 d-flex align-items-center justify-content-center gap-2"
                    disabled={isSubmitting}
                  >
                    <LockKeyhole size={16} />
                    <span>{isSubmitting ? 'جاري الحفظ...' : 'حفظ كلمة المرور الجديدة'}</span>
                  </button>
                  <div className="text-center mt-3">
                    <Link to="/login" className="small text-decoration-none">
                      العودة لتسجيل الدخول
                    </Link>
                  </div>
                </Form>
              )}
            </Formik>
          )}
        </div>
      </div>
    </div>
  );
}
