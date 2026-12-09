// src/components/layout/AdminLayout.jsx
import { useState, useMemo, useEffect } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import logoImg from '../../assets/images/Icon.png';
import '../../styles/admin.css';

const NAV_ITEMS = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: 'dashboard' },
  { to: '/admin/clients', label: 'Clients & Agents', icon: 'users' },
  { to: '/admin/documents', label: 'Documents', icon: 'doc' },
  { to: '/admin/payments', label: 'Payments & Expenses', icon: 'wallet' },
  { to: '/admin/properties', label: 'Properties', icon: 'home' },
  { to: '/admin/sales', label: 'Sales', icon: 'calendar' },
  { to: '/admin/staff', label: 'Staff', icon: 'badge' },
  { to: '/admin/audit-logs', label: 'Audit Logs', icon: 'audit' },
  { to: '/admin/reports', label: 'Reports', icon: 'chart' },
];

const DEVELOPERS = [
  {
    name: 'Mischi Jeda J. Elumba',
    facebook: 'https://www.facebook.com/mischijeda.elumba.1/',
  },
  {
    name: 'Jade Mark B. Caincay',
    facebook: 'https://www.facebook.com/gwapooo.jm',
  },
  {
    name: 'Yves L. Calabroso',
    facebook: 'https://www.facebook.com/ybizzzz',
  },
  {
    name: 'Roderick S. Obordo',
    facebook: 'https://www.facebook.com/profile.php?id=61590524484769',
  },
];

const NavIcon = ({ name }) => {
  switch (name) {
    case 'dashboard':
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="3" y="3" width="7" height="7" />
          <rect x="14" y="3" width="7" height="7" />
          <rect x="14" y="14" width="7" height="7" />
          <rect x="3" y="14" width="7" height="7" />
        </svg>
      );
    case 'users':
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );
    case 'doc':
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="16" y1="13" x2="8" y2="13" />
          <line x1="16" y1="17" x2="8" y2="17" />
        </svg>
      );
    case 'wallet':
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M21 12V7H5a2 2 0 0 1 0-4h14v4" />
          <path d="M3 5v14a2 2 0 0 0 2 2h16v-5" />
          <path d="M18 12a2 2 0 0 0 0 4h4v-4Z" />
        </svg>
      );
    case 'home':
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
          <polyline points="9 22 9 12 15 12 15 22" />
        </svg>
      );
    case 'calendar':
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
          <line x1="16" y1="2" x2="16" y2="6" />
          <line x1="8" y1="2" x2="8" y2="6" />
          <line x1="3" y1="10" x2="21" y2="10" />
        </svg>
      );
    case 'badge':
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <circle cx="9" cy="11" r="2" />
          <path d="M6 16c0-1.5 1.3-2.5 3-2.5s3 1 3 2.5" />
          <line x1="15" y1="10" x2="18" y2="10" />
          <line x1="15" y1="14" x2="18" y2="14" />
        </svg>
      );
    case 'audit':
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M9 11l3 3L22 4" />
          <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
        </svg>
      );
    case 'archive':
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <polyline points="21 8 21 21 3 21 3 8" />
          <rect x="1" y="3" width="22" height="5" />
          <line x1="10" y1="12" x2="14" y2="12" />
        </svg>
      );
    case 'chart':
    default:
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <line x1="18" y1="20" x2="18" y2="10" />
          <line x1="12" y1="20" x2="12" y2="4" />
          <line x1="6" y1="20" x2="6" y2="14" />
        </svg>
      );
  }
};

export default function AdminLayout() {
  const navigate = useNavigate();
  const { signOut, agentName, role, user } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );
  const [showInfoModal, setShowInfoModal] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const { displayName, initials } = useMemo(() => {
    const resolvedName =
      String(
        agentName ||
          user?.name ||
          user?.full_name ||
          [user?.first_name, user?.last_name].filter(Boolean).join(' ') ||
          'Admin'
      ).trim() || 'Admin';

    const abbr =
      resolvedName
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((w) => w[0].toUpperCase())
        .join('') || 'AD';

    return { displayName: resolvedName, initials: abbr };
  }, [agentName, user]);

  const handleConfirmLogout = async () => {
    try {
      setIsLoggingOut(true);
      await signOut();
    } finally {
      setIsLoggingOut(false);
      setShowLogoutModal(false);
    }
  };

  const navbarHeight = 64;
  const sidebarWidth = 260;

  return (
    <div className="admin-dashboard-wrapper">
      <style>{`
        .ad-corner-btn.ad-summary-btn {
          background-color: #118249;
          color: #ffffff;
          border: 1px solid #118249;
          border-radius: 7px;
          font-weight: 700;
          box-shadow: 0 3px 8px rgba(17, 130, 73, 0.22);
          transition: background-color 0.2s ease, transform 0.15s ease, box-shadow 0.2s ease;
        }
        .ad-corner-btn.ad-summary-btn:hover {
          background-color: #0d693a;
          border-color: #0d693a;
          color: #ffffff;
          box-shadow: 0 5px 12px rgba(17, 130, 73, 0.28);
        }
        .ad-corner-btn.ad-summary-btn:active {
          transform: translateY(1px);
        }

        .ad-corner-btn.ad-archived-btn {
          background-color: #ffffff;
          color: #118249;
          border: 1px solid #d6dfd4;
          border-radius: 8px;
          font-weight: 600;
          text-decoration: none;
          box-shadow: 0 1px 3px rgba(15, 23, 42, 0.04);
          transition: background-color 0.2s ease, border-color 0.2s ease, color 0.2s ease;
        }
        .ad-corner-btn.ad-archived-btn:hover,
        .ad-corner-btn.ad-archived-btn.active {
          background-color: #f3faf5;
          border-color: #118249;
          color: #0d693a;
        }
      `}</style>

      <nav
        className="ad-navbar"
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          height: `${navbarHeight}px`,
          zIndex: 40,
        }}
      >
        <div className="ad-nav-left">
          <button
            type="button"
            className="ad-menu-toggle"
            onClick={() => setSidebarOpen((prev) => !prev)}
            aria-label="Toggle Menu"
          >
            ☰
          </button>
          <img src={logoImg} alt="Haruhay Logo" className="ad-logo-img" />
          <div className="ad-brand-text">
            <span className="ad-brand-title">HARUHAY</span>
            <span className="ad-brand-subtitle">REALTY</span>
          </div>
        </div>

        <div className="ad-nav-right">
          <button
            type="button"
            className="ad-corner-btn ad-summary-btn"
            onClick={() => navigate('/admin/summary')}
            title="Summary"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="20" x2="18" y2="10" />
              <line x1="12" y1="20" x2="12" y2="4" />
              <line x1="6" y1="20" x2="6" y2="14" />
            </svg>
            <span>Summary</span>
          </button>

          <NavLink
            to="/admin/archived-data"
            className={({ isActive }) => `ad-corner-btn ad-archived-btn${isActive ? ' active' : ''}`}
            title="Archived Data"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="21 8 21 21 3 21 3 8" />
              <rect x="1" y="3" width="22" height="5" />
              <line x1="10" y1="12" x2="14" y2="12" />
            </svg>
            <span>Archived Data</span>
          </NavLink>

          <button
            type="button"
            className="ad-corner-btn danger"
            onClick={() => navigate('/admin/danger-zone')}
            title="Danger Zone"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
              <line x1="12" y1="9" x2="12" y2="13" />
              <line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
            <span>Danger Zone</span>
          </button>

          <button
            type="button"
            className="ad-info-btn"
            onClick={() => setShowInfoModal(true)}
            title="System Developers"
            aria-label="System Developers"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="16" x2="12" y2="12" />
              <line x1="12" y1="8" x2="12.01" y2="8" />
            </svg>
          </button>
        </div>
      </nav>

      <div
        className="ad-shell"
        style={{
          paddingTop: `${navbarHeight}px`,
          minHeight: '100dvh',
        }}
      >
        {sidebarOpen && (
          <div
            className="ad-sidebar-backdrop"
            style={{ zIndex: 29 }}
            onClick={() => setSidebarOpen(false)}
          />
        )}

        <aside
          className={`ad-sidebar ${sidebarOpen ? 'open' : ''}`}
          style={{
            position: 'fixed',
            top: `${navbarHeight}px`,
            left: 0,
            bottom: 0,
            width: `${sidebarWidth}px`,
            height: `calc(100dvh - ${navbarHeight}px)`,
            maxHeight: `calc(100dvh - ${navbarHeight}px)`,
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            flexShrink: 0,
            zIndex: 30,
          }}
        >
          <div className="ad-sidebar-profile-wrap" style={{ flexShrink: 0 }}>
            <div className="ad-profile">
              <div className="ad-avatar">{initials}</div>
              <div className="ad-user-info">
                <span className="ad-user-name">{displayName}</span>
                <span className="ad-user-role">{role || 'admin'}</span>
              </div>
            </div>
          </div>

          <div className="ad-sidebar-label" style={{ flexShrink: 0 }}>Navigation</div>
          <nav
            className="ad-sidebar-nav"
            style={{
              flex: 1,
              minHeight: 0,
              overflowY: 'auto',
            }}
          >
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) => `ad-sidebar-link ${isActive ? 'active' : ''}`}
              >
                <NavIcon name={item.icon} />
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>

          <div className="ad-sidebar-footer" style={{ flexShrink: 0 }}>
            <button
              type="button"
              className="ad-signout"
              onClick={() => {
                setSidebarOpen(false);
                setShowLogoutModal(true);
              }}
              title="Sign Out"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
              <span>Sign Out</span>
            </button>
          </div>
        </aside>

        <main
          className="ad-main"
          style={{
            marginLeft: isMobile ? 0 : `${sidebarWidth}px`,
            marginRight: 0,
            maxWidth: 'none',
          }}
        >
          <div style={{ width: '100%', maxWidth: '1200px', margin: '0 auto' }}>
            <Outlet context={{ displayName }} />
          </div>
        </main>
      </div>

      {showLogoutModal && (
        <div
          className="ad-modal-overlay"
          style={{ zIndex: 60 }}
          onClick={() => !isLoggingOut && setShowLogoutModal(false)}
        >
          <div className="ad-modal small" onClick={(e) => e.stopPropagation()}>
            <div className="ad-modal-header">
              <h2 className="ad-modal-title">Confirm Sign Out</h2>
              <button
                type="button"
                className="ad-modal-close"
                disabled={isLoggingOut}
                onClick={() => setShowLogoutModal(false)}
              >
                ✕
              </button>
            </div>
            <div className="ad-modal-body">
              <p className="ad-dev-intro">
                Are you sure you want to sign out of your account?
              </p>
            </div>
            <div className="ad-modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
              <button
                type="button"
                className="ad-btn-outline"
                disabled={isLoggingOut}
                onClick={() => setShowLogoutModal(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="ad-btn-primary"
                disabled={isLoggingOut}
                onClick={handleConfirmLogout}
              >
                {isLoggingOut ? 'Signing Out...' : 'Sign Out'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showInfoModal && (
        <div
          className="ad-modal-overlay"
          style={{ zIndex: 60 }}
          onClick={() => setShowInfoModal(false)}
        >
          <div className="ad-modal small" onClick={(e) => e.stopPropagation()}>
            <div className="ad-modal-header">
              <h2 className="ad-modal-title">System Developers</h2>
              <button
                type="button"
                className="ad-modal-close"
                onClick={() => setShowInfoModal(false)}
              >
                ✕
              </button>
            </div>
            <div className="ad-modal-body">
              <p className="ad-dev-intro">
                Developed for Haruhay Realty. Connect with the development team on Facebook:
              </p>
              <ul className="ad-dev-list">
                {DEVELOPERS.map((dev) => (
                  <li key={dev.name} className="ad-dev-item">
                    <span className="ad-dev-name">{dev.name}</span>
                    <a
                      href={dev.facebook}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ad-btn-outline ad-dev-link"
                    >
                      Facebook
                    </a>
                  </li>
                ))}
              </ul>
            </div>
            <div className="ad-modal-footer">
              <button
                type="button"
                className="ad-btn-primary"
                onClick={() => setShowInfoModal(false)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}