import React, { useCallback, useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { Plus, Shield, Mail, Power, PowerOff, Key, Activity } from 'lucide-react';
import { authApi } from '../../api/authApi';
import { useAuth } from '../../context/AuthContext';
import { PERMISSION_LIST, ROLES } from '../../constants/amana';
import { extractApiError, formatDateAr } from '../../utils/formatters';
import PageHeader from '../../components/PageHeader';
import DataTable from '../../components/DataTable';
import StatusBadge from '../../components/StatusBadge';
import ConfirmationDialog from '../../components/ConfirmationDialog';

const DEFAULT_SELECTED_PERMS = [
  'MANAGE_DONATIONS',
  'MANAGE_BENEFICIARIES',
  'MANAGE_ALLOCATIONS',
  'MANAGE_ASSIGNMENTS',
  'VIEW_REPORTS',
];

export default function AdminsPage() {
  const { user: currentUser } = useAuth();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Invite / Create modal
  const [showCreate, setShowCreate] = useState(false);
  const [createForm, setCreateForm] = useState({
    name: '',
    email: '',
    phone: '',
    role: ROLES.ADMIN,
    password: '',
    permissions: DEFAULT_SELECTED_PERMS,
  });
  const [creating, setCreating] = useState(false);

  // Edit Permissions modal
  const [editingAdmin, setEditingAdmin] = useState(null);
  const [editPerms, setEditPerms] = useState([]);
  const [editRole, setEditRole] = useState(ROLES.ADMIN);
  const [savingPerms, setSavingPerms] = useState(false);

  // Activity modal
  const [activityModal, setActivityModal] = useState({ open: false, admin: null, logs: [], loading: false });

  // Confirm status toggle
  const [confirmAction, setConfirmAction] = useState({ open: false, type: '', admin: null, loading: false });

  const loadAdmins = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await authApi.listAdmins();
      setRows(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAdmins();
  }, [loadAdmins]);

  const toggleCreatePerm = (permKey) => {
    setCreateForm((prev) => {
      const exists = prev.permissions.includes(permKey);
      return {
        ...prev,
        permissions: exists ? prev.permissions.filter((p) => p !== permKey) : [...prev.permissions, permKey],
      };
    });
  };

  const handleCreateAdmin = async (e) => {
    e.preventDefault();
    if (createForm.role === ROLES.ADMIN && createForm.permissions.length === 0) {
      toast.error('يرجى تحديد صلاحية واحدة على الأقل للمشرف');
      return;
    }
    setCreating(true);
    try {
      const payload = {
        name: createForm.name.trim(),
        email: createForm.email.trim(),
        phone: createForm.phone.trim(),
        role: createForm.role,
        permissions: createForm.role === ROLES.SUPER_ADMIN ? [] : createForm.permissions,
        ...(createForm.password ? { password: createForm.password } : {}),
      };
      const res = await authApi.createAdmin(payload);
      toast.success(res.message || 'تم إنشاء المشرف وإرسال رسالة تأكيد البريد الإلكتروني');
      setShowCreate(false);
      setCreateForm({
        name: '',
        email: '',
        phone: '',
        role: ROLES.ADMIN,
        password: '',
        permissions: DEFAULT_SELECTED_PERMS,
      });
      loadAdmins();
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setCreating(false);
    }
  };

  const handleResendVerification = async (admin) => {
    try {
      const res = await authApi.resendAdminVerification(admin.id);
      toast.success(res.message || 'تم إعادة إرسال رسالة التحقق');
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const openEditPermissions = (admin) => {
    setEditingAdmin(admin);
    setEditRole(admin.role);
    setEditPerms(Array.isArray(admin.permissions) ? [...admin.permissions] : []);
  };

  const toggleEditPerm = (permKey) => {
    setEditPerms((prev) => (prev.includes(permKey) ? prev.filter((p) => p !== permKey) : [...prev, permKey]));
  };

  const handleSavePermissions = async (e) => {
    e.preventDefault();
    if (!editingAdmin) return;
    setSavingPerms(true);
    try {
      await authApi.updateAdminPermissions(editingAdmin.id, {
        role: editRole,
        permissions: editRole === ROLES.SUPER_ADMIN ? [] : editPerms,
      });
      toast.success('تم تحديث صلاحيات المشرف فوراً');
      setEditingAdmin(null);
      loadAdmins();
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setSavingPerms(false);
    }
  };

  const openActivity = async (admin) => {
    setActivityModal({ open: true, admin, logs: [], loading: true });
    try {
      const res = await authApi.getAdminActivity(admin.id, { limit: 30 });
      setActivityModal({ open: true, admin, logs: res.data || [], loading: false });
    } catch (err) {
      toast.error(extractApiError(err));
      setActivityModal((prev) => ({ ...prev, loading: false }));
    }
  };

  const executeConfirmAction = async () => {
    const { type, admin } = confirmAction;
    if (!admin) return;
    setConfirmAction((prev) => ({ ...prev, loading: true }));
    try {
      if (type === 'activate') {
        await authApi.activateAdmin(admin.id);
        toast.success('تم تفعيل حساب المشرف بنجاح');
      } else {
        await authApi.deactivateAdmin(admin.id);
        toast.success('تم إيقاف حساب المشرف وإنهاء جلساته النشطة');
      }
      setConfirmAction({ open: false, type: '', admin: null, loading: false });
      loadAdmins();
    } catch (err) {
      toast.error(extractApiError(err));
      setConfirmAction((prev) => ({ ...prev, loading: false }));
    }
  };

  const columns = [
    { key: 'code', label: 'الكود', cellClassName: 'tabular-nums fw-bold' },
    {
      key: 'name',
      label: 'الاسم والبريد',
      render: (r) => (
        <div>
          <div className="fw-semibold">{r.name}</div>
          <div className="small text-muted">{r.email}</div>
        </div>
      ),
    },
    {
      key: 'role',
      label: 'الدور',
      render: (r) => (
        <StatusBadge
          customLabel={r.role === ROLES.SUPER_ADMIN ? 'مدير عام أعلى' : 'مشرف إدارة'}
          customTone={r.role === ROLES.SUPER_ADMIN ? 'info' : 'muted'}
        />
      ),
    },
    {
      key: 'emailVerified',
      label: 'توثيق البريد',
      render: (r) => (
        <StatusBadge
          customLabel={r.emailVerified ? 'موثق' : 'بانتظار التأكيد'}
          customTone={r.emailVerified ? 'success' : 'warning'}
        />
      ),
    },
    {
      key: 'status',
      label: 'حالة الحساب',
      render: (r) => <StatusBadge status={r.status} group="user" />,
    },
    {
      key: 'permissions',
      label: 'الصلاحيات',
      render: (r) =>
        r.role === ROLES.SUPER_ADMIN ? (
          <span className="small text-primary fw-semibold">صلاحيات كاملة</span>
        ) : (
          <span className="small text-muted tabular-nums">{(r.permissions || []).length} صلاحية</span>
        ),
    },
    {
      key: 'actions',
      label: 'إجراءات',
      render: (r) => {
        const isSelf = String(r.id) === String(currentUser?.id);
        const canModifyTarget = r.role !== ROLES.SUPER_ADMIN || currentUser?.role === ROLES.SUPER_ADMIN;
        return (
          <div className="d-flex flex-wrap gap-1">
            {!r.emailVerified && (
              <button
                type="button"
                className="btn btn-sm btn-outline-primary"
                title="إعادة إرسال رابط التحقق"
                onClick={() => handleResendVerification(r)}
              >
                <Mail size={13} />
              </button>
            )}
            {r.status !== 'active' ? (
              <button
                type="button"
                className="btn btn-sm btn-outline-success"
                disabled={!r.emailVerified || !canModifyTarget}
                title={!r.emailVerified ? 'يجب تأكيد البريد الإلكتروني أولاً قبل التفعيل' : 'تفعيل الحساب'}
                onClick={() => setConfirmAction({ open: true, type: 'activate', admin: r, loading: false })}
              >
                <Power size={13} />
              </button>
            ) : (
              !isSelf &&
              canModifyTarget && (
                <button
                  type="button"
                  className="btn btn-sm btn-outline-danger"
                  title="إيقاف الحساب"
                  onClick={() => setConfirmAction({ open: true, type: 'deactivate', admin: r, loading: false })}
                >
                  <PowerOff size={13} />
                </button>
              )
            )}
            {canModifyTarget && (
              <button
                type="button"
                className="btn btn-sm btn-light border"
                title="تعديل الصلاحيات"
                onClick={() => openEditPermissions(r)}
              >
                <Key size={13} />
              </button>
            )}
            <button
              type="button"
              className="btn btn-sm btn-light border"
              title="سجل نشاط المشرف"
              onClick={() => openActivity(r)}
            >
              <Activity size={13} />
            </button>
          </div>
        );
      },
    },
  ];

  return (
    <div>
      <PageHeader
        title="إدارة حسابات المشرفين والصلاحيات (RBAC)"
        subtitle="دعوة وتفعيل المشرفين وتحديد صلاحيات الوصول الدقيقة ومتابعة سجل النشاط"
        actions={
          <button
            type="button"
            className="btn amana-btn-primary d-flex align-items-center gap-2"
            onClick={() => setShowCreate(true)}
          >
            <Plus size={16} /> دعوة / إضافة مشرف
          </button>
        }
      />

      <div className="amana-card">
        <div className="amana-card-body p-0">
          <DataTable
            columns={columns}
            rows={rows}
            loading={loading}
            error={error}
            onRetry={loadAdmins}
            emptyTitle="لا توجد حسابات إدارية إضافية"
          />
        </div>
      </div>

      {/* Invite / Create Admin Modal */}
      {showCreate && (
        <div className="modal d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(15, 23, 42, 0.55)' }}>
          <div className="modal-dialog modal-lg modal-dialog-scrollable">
            <form className="modal-content" onSubmit={handleCreateAdmin}>
              <div className="modal-header">
                <h5 className="modal-title fw-bold d-flex align-items-center gap-2">
                  <Shield size={18} /> دعوة / إضافة مشرف جديد
                </h5>
                <button type="button" className="btn-close" onClick={() => setShowCreate(false)} />
              </div>
              <div className="modal-body">
                <div className="alert alert-info small">
                  سيتم إرسال رابط تأكيد البريد الإلكتروني عبر SMTP. لا يمكن تفعيل الحساب قبل تأكيد البريد الإلكتروني.
                </div>
                <div className="row g-3 mb-3">
                  <div className="col-md-6">
                    <label className="form-label small fw-semibold">الاسم الكامل *</label>
                    <input
                      type="text"
                      required
                      className="form-control"
                      value={createForm.name}
                      onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label small fw-semibold">البريد الإلكتروني *</label>
                    <input
                      type="email"
                      required
                      className="form-control"
                      value={createForm.email}
                      onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                    />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label small fw-semibold">رقم الهاتف المصري *</label>
                    <input
                      type="text"
                      required
                      className="form-control tabular-nums"
                      placeholder="01012345678"
                      value={createForm.phone}
                      onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value })}
                    />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label small fw-semibold">الدور الوظيفي</label>
                    <select
                      className="form-select"
                      value={createForm.role}
                      onChange={(e) => setCreateForm({ ...createForm, role: e.target.value })}
                    >
                      <option value={ROLES.ADMIN}>مشرف بصلاحيات محددة (Admin)</option>
                      {currentUser?.role === ROLES.SUPER_ADMIN && (
                        <option value={ROLES.SUPER_ADMIN}>مدير عام أعلى (Super Admin)</option>
                      )}
                    </select>
                  </div>
                  <div className="col-md-4">
                    <label className="form-label small fw-semibold">كلمة مرور مبدئية (اختياري)</label>
                    <input
                      type="password"
                      minLength={8}
                      className="form-control"
                      placeholder="تُترك فارغة لإرسال رابط تعيين"
                      value={createForm.password}
                      onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })}
                    />
                  </div>
                </div>

                {createForm.role === ROLES.ADMIN && (
                  <div>
                    <label className="form-label small fw-semibold d-block mb-2">الصلاحيات المسموحة</label>
                    <div className="row g-2">
                      {PERMISSION_LIST.map((p) => (
                        <div key={p.key} className="col-md-6">
                          <label className="d-flex align-items-center gap-2 p-2 border rounded small cursor-pointer">
                            <input
                              type="checkbox"
                              className="form-check-input m-0"
                              checked={createForm.permissions.includes(p.key)}
                              onChange={() => toggleCreatePerm(p.key)}
                            />
                            <span>{p.labelAr}</span>
                          </label>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-light border" onClick={() => setShowCreate(false)}>
                  إلغاء
                </button>
                <button type="submit" className="btn amana-btn-primary" disabled={creating}>
                  {creating ? 'جاري الإنشاء والإرسال...' : 'إنشاء وإرسال رابط التحقق'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Permissions Modal */}
      {editingAdmin && (
        <div className="modal d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(15, 23, 42, 0.55)' }}>
          <div className="modal-dialog modal-lg modal-dialog-scrollable">
            <form className="modal-content" onSubmit={handleSavePermissions}>
              <div className="modal-header">
                <h5 className="modal-title fw-bold">تعديل صلاحيات: {editingAdmin.name}</h5>
                <button type="button" className="btn-close" onClick={() => setEditingAdmin(null)} />
              </div>
              <div className="modal-body">
                {currentUser?.role === ROLES.SUPER_ADMIN && (
                  <div className="mb-3">
                    <label className="form-label small fw-semibold">الدور الوظيفي</label>
                    <select className="form-select" value={editRole} onChange={(e) => setEditRole(e.target.value)}>
                      <option value={ROLES.ADMIN}>مشرف بصلاحيات محددة (Admin)</option>
                      <option value={ROLES.SUPER_ADMIN}>مدير عام أعلى (Super Admin)</option>
                    </select>
                  </div>
                )}

                {editRole === ROLES.ADMIN ? (
                  <div className="row g-2">
                    {PERMISSION_LIST.map((p) => (
                      <div key={p.key} className="col-md-6">
                        <label className="d-flex align-items-center gap-2 p-2 border rounded small cursor-pointer">
                          <input
                            type="checkbox"
                            className="form-check-input m-0"
                            checked={editPerms.includes(p.key)}
                            onChange={() => toggleEditPerm(p.key)}
                          />
                          <span>{p.labelAr}</span>
                        </label>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="alert alert-primary small mb-0">
                    يمتلك المدير العام الأعلى جميع الصلاحيات تلقائياً.
                  </div>
                )}
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-light border" onClick={() => setEditingAdmin(null)}>
                  إلغاء
                </button>
                <button type="submit" className="btn amana-btn-primary" disabled={savingPerms}>
                  {savingPerms ? 'جاري الحفظ...' : 'حفظ الصلاحيات'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Activity Modal */}
      {activityModal.open && (
        <div className="modal d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(15, 23, 42, 0.55)' }}>
          <div className="modal-dialog modal-lg modal-dialog-scrollable">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title fw-bold">سجل نشاط: {activityModal.admin?.name}</h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setActivityModal({ open: false, admin: null, logs: [], loading: false })}
                />
              </div>
              <div className="modal-body">
                {activityModal.loading ? (
                  <div className="text-center py-4 small text-muted">جاري تحميل السجل...</div>
                ) : activityModal.logs.length === 0 ? (
                  <div className="text-center py-4 small text-muted">لا توجد أنشطة مسجلة لهذا الحساب بعد</div>
                ) : (
                  <div className="table-responsive">
                    <table className="table table-sm align-middle mb-0">
                      <thead className="table-light">
                        <tr>
                          <th>التاريخ</th>
                          <th>الإجراء</th>
                          <th>الكيان</th>
                          <th>المرجع</th>
                        </tr>
                      </thead>
                      <tbody>
                        {activityModal.logs.map((log) => (
                          <tr key={log._id || log.id}>
                            <td className="small tabular-nums">{formatDateAr(log.createdAt)}</td>
                            <td className="small fw-semibold">{log.action}</td>
                            <td className="small">{log.entityType}</td>
                            <td className="small tabular-nums text-muted">{log.entityId || '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-light border"
                  onClick={() => setActivityModal({ open: false, admin: null, logs: [], loading: false })}
                >
                  إغلاق
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmationDialog
        open={confirmAction.open}
        title={confirmAction.type === 'activate' ? 'تفعيل حساب المشرف' : 'إيقاف حساب المشرف'}
        message={
          confirmAction.type === 'activate'
            ? `هل تريد تفعيل حساب (${confirmAction.admin?.name}) ليتمكن من تسجيل الدخول؟`
            : `هل تريد إيقاف حساب (${confirmAction.admin?.name}) وإنهاء جميع جلساته فوراً؟`
        }
        confirmLabel={confirmAction.type === 'activate' ? 'تفعيل الحساب' : 'إيقاف الحساب'}
        confirmVariant={confirmAction.type === 'activate' ? 'success' : 'danger'}
        loading={confirmAction.loading}
        onConfirm={executeConfirmAction}
        onCancel={() => setConfirmAction({ open: false, type: '', admin: null, loading: false })}
      />
    </div>
  );
}
