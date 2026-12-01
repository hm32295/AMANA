import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  HeartHandshake,
  Tags,
  Users,
  UserPlus,
  Truck,
  Layers,
  ClipboardList,
  Wallet,
  CheckSquare,
  Receipt,
  BarChart3,
  ShieldAlert,
  ShieldCheck,
  UserCog,
  Settings,
  LogOut,
  Menu,
  X,
  Globe,
} from 'lucide-react';
import BrandLogo from '../assets/BrandLogo';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../context/I18nContext';
import { PERMISSIONS, ROLES } from '../constants/amana';

const ADMIN_SECTIONS = [
  {
    labelKey: 'نظرة عامة',
    items: [
      { to: '/admin/dashboard', key: 'dashboard', icon: LayoutDashboard },
      { to: '/admin/reports', key: 'reports', icon: BarChart3, perms: [PERMISSIONS.VIEW_REPORTS] },
    ],
  },
  {
    labelKey: 'الموارد والتبرعات',
    items: [
      {
        to: '/admin/donations',
        key: 'donations',
        icon: HeartHandshake,
        perms: [PERMISSIONS.MANAGE_DONATIONS, PERMISSIONS.MANAGE_ALLOCATIONS, PERMISSIONS.MANAGE_ASSIGNMENTS],
      },
      { to: '/admin/donation-types', key: 'donationTypes', icon: Tags, perms: [PERMISSIONS.MANAGE_DONATION_TYPES] },
    ],
  },
  {
    labelKey: 'المستفيدون والمندوبون',
    items: [
      {
        to: '/admin/beneficiaries',
        key: 'beneficiaries',
        icon: Users,
        perms: [PERMISSIONS.MANAGE_BENEFICIARIES, PERMISSIONS.VIEW_REPORTS],
      },
      {
        to: '/admin/beneficiary-requests',
        key: 'beneficiaryRequests',
        icon: UserPlus,
        perms: [PERMISSIONS.APPROVE_BENEFICIARY_REQUESTS, PERMISSIONS.MANAGE_BENEFICIARIES],
      },
      { to: '/admin/distributors', key: 'distributors', icon: Truck, perms: [PERMISSIONS.MANAGE_DISTRIBUTORS] },
    ],
  },
  {
    labelKey: 'التخصيص والعهد والصرف',
    items: [
      {
        to: '/admin/allocations',
        key: 'allocations',
        icon: Layers,
        perms: [PERMISSIONS.MANAGE_ALLOCATIONS, PERMISSIONS.MANAGE_ASSIGNMENTS],
      },
      { to: '/admin/assignments', key: 'assignments', icon: ClipboardList, perms: [PERMISSIONS.MANAGE_ASSIGNMENTS] },
      {
        to: '/admin/custody',
        key: 'custody',
        icon: Wallet,
        perms: [PERMISSIONS.MANAGE_CUSTODY, PERMISSIONS.MANAGE_RECONCILIATION],
      },
      {
        to: '/admin/distributions',
        key: 'distributions',
        icon: CheckSquare,
        perms: [PERMISSIONS.MANAGE_DISTRIBUTIONS, PERMISSIONS.MANAGE_RECONCILIATION],
      },
      { to: '/admin/receipts', key: 'receipts', icon: Receipt },
    ],
  },
  {
    labelKey: 'الحوكمة والإعدادات',
    items: [
      { to: '/admin/admins', key: 'admins', icon: ShieldCheck, perms: [PERMISSIONS.MANAGE_ADMINS] },
      { to: '/admin/audit-logs', key: 'auditLogs', icon: ShieldAlert, perms: [PERMISSIONS.VIEW_AUDIT_LOGS] },
      { to: '/admin/settings', key: 'settings', icon: Settings, perms: [PERMISSIONS.MANAGE_SETTINGS] },
      { to: '/admin/account', key: 'account', icon: UserCog },
    ],
  },
];

export default function AdminLayout() {
  const { user, logout, hasPermission } = useAuth();
  const { t, lang, toggleLang } = useI18n();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="amana-admin-shell">
      {sidebarOpen && (
        <div
          className="d-lg-none position-fixed top-0 start-0 w-100 h-100"
          style={{ backgroundColor: 'rgba(15, 23, 42, 0.45)', zIndex: 1025 }}
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={`amana-sidebar no-print ${sidebarOpen ? 'open' : ''}`}>
        <div className="d-flex align-items-center justify-content-between p-3 border-bottom border-white border-opacity-10">
          <div className="d-flex align-items-center gap-2">
            <BrandLogo size={34} light />
            <div>
              <div className="fw-bold text-white lh-sm">{t.appName}</div>
              <div className="text-white-50" style={{ fontSize: '0.7rem' }}>
                الإدارة المالية والرقابة
              </div>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-sm text-white d-lg-none"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="flex-grow-1 pb-4">
          {ADMIN_SECTIONS.map((sec) => {
            const visibleItems = sec.items.filter((item) => !item.perms || hasPermission(...item.perms));
            if (visibleItems.length === 0) return null;
            return (
              <div key={sec.labelKey}>
                <div className="nav-section-label">{sec.labelKey}</div>
                {visibleItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => setSidebarOpen(false)}
                      className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
                    >
                      <Icon size={17} />
                      <span>{t.nav[item.key]}</span>
                    </NavLink>
                  );
                })}
              </div>
            );
          })}
        </nav>
      </aside>

      <div className="amana-main-column">
        <header className="amana-topbar d-flex align-items-center justify-content-between gap-2 no-print">
          <div className="d-flex align-items-center gap-2">
            <button
              type="button"
              className="btn btn-sm btn-outline-secondary d-lg-none"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={18} />
            </button>
            <div className="small text-muted d-none d-sm-block">{t.appSubtitle}</div>
          </div>

          <div className="d-flex align-items-center gap-2">
            <button
              type="button"
              className="btn btn-sm btn-light border d-flex align-items-center gap-1"
              onClick={toggleLang}
              title="تبديل اللغة"
            >
              <Globe size={14} />
              <span>{lang === 'ar' ? 'EN' : 'عربي'}</span>
            </button>

            <NavLink to="/admin/account" className="d-none d-md-flex align-items-center gap-2 border-start ps-2 ms-1 text-decoration-none">
              <div className="text-end lh-sm">
                <div className="small fw-bold text-dark">{user?.name}</div>
                <div className="text-muted tabular-nums" style={{ fontSize: '0.72rem' }}>
                  {user?.code} • {user?.role === ROLES.SUPER_ADMIN ? 'مدير عام أعلى' : 'مشرف إدارة'}
                </div>
              </div>
            </NavLink>

            <button type="button" className="btn btn-sm btn-outline-danger d-flex align-items-center gap-1" onClick={handleLogout}>
              <LogOut size={15} />
              <span className="d-none d-sm-inline">{t.common.logout}</span>
            </button>
          </div>
        </header>

        <main className="amana-content-area">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
