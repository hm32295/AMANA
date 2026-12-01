import React, { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Formik, Form, Field, ErrorMessage } from 'formik';
import * as Yup from 'yup';
import { toast } from 'react-toastify';
import { ShieldCheck, Lock, MailCheck } from 'lucide-react';
import BrandLogo from '../../assets/BrandLogo';
import { useAuth } from '../../context/AuthContext';
import { isAdminRole } from '../../constants/amana';
import { extractApiError } from '../../utils/formatters';

const loginSchema = Yup.object({
  email: Yup.string().email('يرجى إدخال بريد إلكتروني صحيح').required('البريد الإلكتروني مطلوب'),
  password: Yup.string().required('كلمة المرور مطلوبة'),
});

const bootstrapSchema = Yup.object({
  name: Yup.string().min(2, 'الاسم قصير جداً').required('اسم المدير العام مطلوب'),
  email: Yup.string().email('بريد إلكتروني غير صالح').required('البريد الإلكتروني مطلوب'),
  phone: Yup.string().required('رقم الهاتف المصري مطلوب'),
  password: Yup.string().min(8, 'كلمة المرور يجب أن تكون 8 أحرف على الأقل').required('كلمة المرور مطلوبة'),
});

export default function LoginPage() {
  const { authStatus, isAuthenticated, user, login, bootstrapAdmin } = useAuth();
  const navigate = useNavigate();

  const handleRedirect = (loggedUser) => {
    navigate(isAdminRole(loggedUser?.role) ? '/admin/dashboard' : '/distributor/distribute', { replace: true });
  };

  useEffect(() => {
    if (!authStatus.loading && isAuthenticated && user) {
      navigate(isAdminRole(user.role) ? '/admin/dashboard' : '/distributor/distribute', { replace: true });
    }
  }, [authStatus.loading, isAuthenticated, user, navigate]);

  if (authStatus.loading) {
    return (
      <div className="min-vh-100 d-flex align-items-center justify-content-center">
        <div className="spinner-border text-primary" />
      </div>
    );
  }

  return (
    <div className="min-vh-100 d-flex align-items-center justify-content-center p-3" style={{ background: '#f2f5f9' }}>
      <div className="amana-card w-100" style={{ maxWidth: 460 }}>
        <div className="amana-card-body p-4 p-md-5">
          <div className="d-flex align-items-center gap-3 mb-4">
            <BrandLogo size={44} />
            <div>
              <h1 className="h4 fw-bold mb-0 text-dark">أمانة — AMANA</h1>
              <div className="small text-muted">نظام إدارة التبرعات والزكاة وتوزيع المساعدات</div>
            </div>
          </div>

          {!authStatus.initialized ? (
            <>
              <div className="alert alert-info small d-flex align-items-start gap-2">
                <ShieldCheck size={18} className="flex-shrink-0 mt-1" />
                <div>
                  <strong>تهيئة النظام لأول مرة:</strong> لم يتم إنشاء حساب المدير العام الأعلى بعد. أنشئ الحساب لبدء تشغيل المنظومة.
                </div>
              </div>

              <Formik
                initialValues={{ name: '', email: '', phone: '', password: '' }}
                validationSchema={bootstrapSchema}
                onSubmit={async (values, { setSubmitting }) => {
                  try {
                    const createdUser = await bootstrapAdmin(values);
                    toast.success('تم تفعيل حساب المدير العام بنجاح');
                    handleRedirect(createdUser);
                  } catch (err) {
                    toast.error(extractApiError(err));
                  } finally {
                    setSubmitting(false);
                  }
                }}
              >
                {({ isSubmitting }) => (
                  <Form>
                    <div className="mb-3">
                      <label className="form-label small fw-semibold">الاسم الكامل للمدير العام</label>
                      <Field name="name" className="form-control" placeholder="مثال: أحمد محمد" />
                      <ErrorMessage name="name" component="div" className="text-danger small mt-1" />
                    </div>
                    <div className="mb-3">
                      <label className="form-label small fw-semibold">البريد الإلكتروني</label>
                      <Field name="email" type="email" className="form-control" placeholder="admin@organization.org" />
                      <ErrorMessage name="email" component="div" className="text-danger small mt-1" />
                    </div>
                    <div className="mb-3">
                      <label className="form-label small fw-semibold">رقم الهاتف المصري</label>
                      <Field name="phone" className="form-control tabular-nums" placeholder="01012345678" />
                      <ErrorMessage name="phone" component="div" className="text-danger small mt-1" />
                    </div>
                    <div className="mb-4">
                      <label className="form-label small fw-semibold">كلمة المرور (8 أحرف على الأقل)</label>
                      <Field name="password" type="password" className="form-control" />
                      <ErrorMessage name="password" component="div" className="text-danger small mt-1" />
                    </div>
                    <button type="submit" className="btn amana-btn-primary w-100 py-2" disabled={isSubmitting}>
                      {isSubmitting ? 'جاري التهيئة...' : 'تفعيل حساب المدير العام'}
                    </button>
                  </Form>
                )}
              </Formik>
            </>
          ) : (
            <Formik
              initialValues={{ email: '', password: '' }}
              validationSchema={loginSchema}
              onSubmit={async (values, { setSubmitting }) => {
                try {
                  const loggedUser = await login(values);
                  toast.success(`مرحباً ${loggedUser.name}`);
                  handleRedirect(loggedUser);
                } catch (err) {
                  toast.error(extractApiError(err, 'بيانات الدخول غير صحيحة'));
                } finally {
                  setSubmitting(false);
                }
              }}
            >
              {({ isSubmitting }) => (
                <Form>
                  <div className="mb-3">
                    <label className="form-label small fw-semibold">البريد الإلكتروني</label>
                    <Field name="email" type="email" className="form-control" placeholder="name@example.com" />
                    <ErrorMessage name="email" component="div" className="text-danger small mt-1" />
                  </div>
                  <div className="mb-3">
                    <label className="form-label small fw-semibold">كلمة المرور</label>
                    <Field name="password" type="password" className="form-control" />
                    <ErrorMessage name="password" component="div" className="text-danger small mt-1" />
                  </div>
                  <div className="d-flex justify-content-between align-items-center mb-4 small">
                    <Link to="/verify-email" className="text-decoration-none d-inline-flex align-items-center gap-1 text-muted">
                      <MailCheck size={14} /> تفعيل البريد الإلكتروني
                    </Link>
                    <Link to="/forgot-password" className="text-decoration-none">
                      نسيت كلمة المرور؟
                    </Link>
                  </div>
                  <button
                    type="submit"
                    className="btn amana-btn-primary w-100 py-2 d-flex align-items-center justify-content-center gap-2"
                    disabled={isSubmitting}
                  >
                    <Lock size={16} />
                    <span>{isSubmitting ? 'جاري تسجيل الدخول...' : 'تسجيل الدخول (جلسة مستمرة 7 أيام)'}</span>
                  </button>
                </Form>
              )}
            </Formik>
          )}
        </div>
      </div>
    </div>
  );
}
