import React from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { User, Wallet, HandCoins, UserPlus, History, LogOut } from 'lucide-react';
import BrandLogo from '../assets/BrandLogo';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../context/I18nContext';

/**
 * Simplified mobile-friendly Distributor Shell with strictly 5 sections:
 * 1. حسابي
 * 2. العهدة المالية
 * 3. الصرف
 * 4. الأشخاص الذين أضفتهم
 * 5. سجل التوزيع
 */
const DIST_LINKS = [
  { to: '/distributor/distribute', key: 'distribute', icon: HandCoins },
  { to: '/distributor/custody', key: 'custody', icon: Wallet },
  { to: '/distributor/submissions', key: 'submissions', icon: UserPlus },
  { to: '/distributor/history', key: 'history', icon: History },
  { to: '/distributor/account', key: 'account', icon: User },
];

export default function DistributorLayout() {
  const { user, logout } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="amana-dist-shell">
      <header className="amana-dist-header no-print">
        <div className="container-fluid d-flex align-items-center justify-content-between" style={{ maxWidth: 960 }}>
          <div className="d-flex align-items-center gap-2">
            <BrandLogo size={32} light />
            <div>
              <div className="fw-bold lh-sm">{t.appName} — بوابة المندوب</div>
              <div className="small text-white-50" style={{ fontSize: '0.75rem' }}>
                {user?.name} ({user?.code})
              </div>
            </div>
          </div>

          <button type="button" className="btn btn-sm btn-outline-light d-flex align-items-center gap-1" onClick={handleLogout}>
            <LogOut size={15} />
            <span className="d-none d-sm-inline">{t.common.logout}</span>
          </button>
        </div>
      </header>

      <nav className="amana-dist-nav-bar no-print" aria-label="تنقل المندوب">
        {DIST_LINKS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => `amana-dist-nav-link ${isActive ? 'active' : ''}`}
            >
              <Icon size={18} />
              <span>{t.distributorNav[item.key]}</span>
            </NavLink>
          );
        })}
      </nav>

      <main className="container py-3 py-md-4" style={{ maxWidth: 960 }}>
        <Outlet />
      </main>
    </div>
  );
}
