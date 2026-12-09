// src/components/layout/TreasurerLayout.jsx
import { useState, useMemo, useEffect } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import logoImg from '../../assets/images/Icon.png';
import '../../styles/treasurer.css';

const NAV_ITEMS = [
  { to: '/treasurer/dashboard', label: 'Dashboard', icon: 'dashboard' },
  { to: '/treasurer/clients', label: 'Clients & Agents', icon: 'users' },
  { to: '/treasurer/documents', label: 'Documents', icon: 'doc' },
  { to: '/treasurer/payments', label: 'Payments & Expenses', icon: 'wallet' },
  { to: '/treasurer/properties', label: 'Properties', icon: 'home' },
  { to: '/treasurer/sales', label: 'Sales', icon: 'calendar' },
  { to: '/treasurer/staff', label: 'Staff', icon: 'badge' },
  { to: '/treasurer/reports', label: 'Reports', icon: 'chart' },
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

export default function TreasurerLayout() {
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

  const { displayName, initials, profile } = useMemo(() => {
    const resolvedName =
      String(
        agentName ||
          user?.name ||
          user?.full_name ||
          [user?.first_name, user?.last_name].filter(Boolean).join(' ') ||
          'Treasurer'
      ).trim() || 'Treasurer';

    const nameParts = resolvedName.split(/\s+/).filter(Boolean);
    const abbr =
      nameParts
        .slice(0, 2)
        .map((w) => w[0].toUpperCase())
        .join('') || 'TR';

    return {
      displayName: resolvedName,
      initials: abbr,
      profile: {
        firstName: user?.first_name || nameParts[0] || 'Treasurer',
        lastName: user?.last_name || nameParts.slice(1).join(' ') || '',
      },
    };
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
    <div className="treasurer-dashboard-wrapper">
      {/* TOP NAVBAR */}
      <nav
        className="tr-navbar"
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          height: `${navbarHeight}px`,
          zIndex: 40,
        }}
      >
        <div className="tr-nav-left">
          <button
            type="button"
            className="tr-menu-toggle"
            onClick={() => setSidebarOpen((prev) => !prev)}
            aria-label="Toggle Menu"
          >
            ☰
          </button>
          <img src={logoImg} alt="Haruhay Logo" className="tr-logo-img" />
          <div className="tr-brand-text">
            <span className="tr-brand-title">HARUHAY</span>
            <span className="tr-brand-subtitle">REALTY</span>
          </div>
        </div>

        <div className="tr-nav-right">
          <button
            type="button"
            className="tr-info-btn"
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

      {/* BODY: SIDEBAR + MAIN CONTENT */}
      <div
        className="tr-shell"
        style={{
          paddingTop: `${navbarHeight}px`,
          minHeight: '100dvh',
        }}
      >
        {sidebarOpen && (
          <div
            className="tr-sidebar-backdrop"
            style={{ zIndex: 29 }}
            onClick={() => setSidebarOpen(false)}
          />
        )}

        <aside
          className={`tr-sidebar ${sidebarOpen ? 'open' : ''}`}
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
          <div className="tr-sidebar-profile-wrap" style={{ flexShrink: 0 }}>
            <div className="tr-profile tr-sidebar-profile" style={{ cursor: 'default' }}>
              <div className="tr-avatar">{initials}</div>
              <div className="tr-user-info">
                <span className="tr-user-name">{displayName}</span>
                <span className="tr-user-role">{role || 'Treasurer'}</span>
              </div>
            </div>
          </div>

          <div className="tr-sidebar-label" style={{ flexShrink: 0 }}>Navigation</div>
          <nav
            className="tr-sidebar-nav"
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
                className={({ isActive }) => `tr-sidebar-link ${isActive ? 'active' : ''}`}
              >
                <NavIcon name={item.icon} />
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>

          <div className="tr-sidebar-footer" style={{ flexShrink: 0 }}>
            <button
              type="button"
              className="tr-signout tr-sidebar-signout"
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
          className="tr-main"
          style={{
            marginLeft: isMobile ? 0 : `${sidebarWidth}px`,
            marginRight: 0,
            maxWidth: 'none',
          }}
        >
          <div style={{ width: '100%', maxWidth: '1200px', margin: '0 auto' }}>
            <Outlet context={{ displayName, initials, profile }} />
          </div>
        </main>
      </div>

      {/* LOGOUT CONFIRMATION MODAL */}
      {showLogoutModal && (
        <div
          className="tr-modal-overlay"
          style={{ zIndex: 60 }}
          onClick={() => !isLoggingOut && setShowLogoutModal(false)}
        >
          <div className="tr-modal small" onClick={(e) => e.stopPropagation()}>
            <div className="tr-modal-header">
              <h2 className="tr-modal-title">Confirm Sign Out</h2>
              <button
                type="button"
                className="tr-modal-close"
                disabled={isLoggingOut}
                onClick={() => setShowLogoutModal(false)}
              >
                ✕
              </button>
            </div>
            <div className="tr-modal-body">
              <p className="tr-dev-intro">
                Are you sure you want to sign out of your account?
              </p>
            </div>
            <div className="tr-modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
              <button
                type="button"
                className="tr-btn-outline"
                disabled={isLoggingOut}
                onClick={() => setShowLogoutModal(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="tr-btn-primary"
                disabled={isLoggingOut}
                onClick={handleConfirmLogout}
              >
                {isLoggingOut ? 'Signing Out...' : 'Sign Out'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SYSTEM DEVELOPERS INFO MODAL */}
      {showInfoModal && (
        <div
          className="tr-modal-overlay"
          style={{ zIndex: 60 }}
          onClick={() => setShowInfoModal(false)}
        >
          <div className="tr-modal small" onClick={(e) => e.stopPropagation()}>
            <div className="tr-modal-header">
              <h2 className="tr-modal-title">System Developers</h2>
              <button
                type="button"
                className="tr-modal-close"
                onClick={() => setShowInfoModal(false)}
              >
                ✕
              </button>
            </div>
            <div className="tr-modal-body">
              <p className="tr-dev-intro">
                Developed for Haruhay Realty. Connect with the development team on Facebook:
              </p>
              <ul className="tr-dev-list">
                {DEVELOPERS.map((dev) => (
                  <li key={dev.name} className="tr-dev-item">
                    <span className="tr-dev-name">{dev.name}</span>
                    <a
                      href={dev.facebook}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="tr-btn-outline tr-dev-link"
                    >
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.84 3.44 8.87 8 9.8V15H8v-3h2V9.5C10 7.57 11.57 6 13.5 6H16v3h-2c-.55 0-1 .45-1 1v2h3v3h-3v6.95c5.05-.5 9-4.76 9-9.95z" />
                      </svg>
                      <span>Facebook</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
            <div className="tr-modal-footer">
              <button
                type="button"
                className="tr-btn-primary"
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