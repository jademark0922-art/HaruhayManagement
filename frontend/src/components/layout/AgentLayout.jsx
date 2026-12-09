// src/components/layout/AgentLayout.jsx
import { useState, useMemo, useEffect } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import axiosClient from '../../api/axiosClient';
import logoImg from '../../assets/images/Icon.png';

const NAV_ITEMS = [
  { to: '/agent/listings', label: 'Property Listings', icon: 'home' },
  { to: '/agent/assigned-properties', label: 'Assigned Properties', icon: 'building' },
  { to: '/agent/assigned-clients', label: 'Assigned Clients', icon: 'users' },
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
    case 'home':
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
          <polyline points="9 22 9 12 15 12 15 22" />
        </svg>
      );
    case 'building':
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="4" y="2" width="16" height="20" rx="2" ry="2" />
          <path d="M9 22v-4h6v4" />
          <path d="M8 6h.01" />
          <path d="M16 6h.01" />
          <path d="M12 6h.01" />
          <path d="M12 10h.01" />
          <path d="M12 14h.01" />
          <path d="M16 10h.01" />
          <path d="M16 14h.01" />
          <path d="M8 10h.01" />
          <path d="M8 14h.01" />
        </svg>
      );
    case 'users':
    default:
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );
  }
};

export default function AgentLayout() {
  const { signOut, user } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );
  const [showInfoModal, setShowInfoModal] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [agentProfile, setAgentProfile] = useState(null);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    let active = true;
    axiosClient
      .get('/agents/me')
      .then((res) => {
        if (!active) return;
        const data = res?.data?.data ?? res?.data ?? {};
        setAgentProfile(data.agent || null);
      })
      .catch(() => {
        // Ignore if /agents/me is unavailable; fall back to auth user
      });
    return () => {
      active = false;
    };
  }, []);

  const { fullProfileName, profileInitials } = useMemo(() => {
    const resolvedName =
      String(
        user?.name ||
          user?.full_name ||
          [user?.first_name, user?.last_name].filter(Boolean).join(' ') ||
          agentProfile?.name ||
          agentProfile?.full_name ||
          [agentProfile?.first_name, agentProfile?.last_name].filter(Boolean).join(' ') ||
          'Agent'
      ).trim() || 'Agent';

    const initials =
      resolvedName
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((w) => w[0].toUpperCase())
        .join('') || 'AG';

    return { fullProfileName: resolvedName, profileInitials: initials };
  }, [user, agentProfile]);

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
    <div className="agent-dashboard-wrapper">
      {/* TOP NAVBAR */}
      <nav
        className="ag-navbar"
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          height: `${navbarHeight}px`,
          zIndex: 40,
        }}
      >
        <div className="ag-nav-left">
          <button
            type="button"
            className="ag-menu-toggle"
            onClick={() => setSidebarOpen((prev) => !prev)}
            aria-label="Toggle Menu"
          >
            ☰
          </button>
          <img src={logoImg} alt="Haruhay Logo" className="ag-logo-img" />
          <div className="ag-brand-text">
            <span className="ag-brand-title">HARUHAY</span>
            <span className="ag-brand-subtitle">REALTY</span>
          </div>
        </div>

        <div className="ag-nav-right">
          <button
            type="button"
            className="ag-info-btn"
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
        className="ag-shell"
        style={{
          paddingTop: `${navbarHeight}px`,
          minHeight: '100dvh',
        }}
      >
        {sidebarOpen && (
          <div
            className="ag-sidebar-backdrop"
            style={{ zIndex: 29 }}
            onClick={() => setSidebarOpen(false)}
          />
        )}

        <aside
          className={`ag-sidebar ${sidebarOpen ? 'open' : ''}`}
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
          <div className="ag-sidebar-profile-wrap" style={{ flexShrink: 0 }}>
            <div className="ag-profile ag-sidebar-profile" style={{ cursor: 'default' }}>
              <div className="ag-avatar">{profileInitials}</div>
              <div className="ag-user-info">
                <span className="ag-user-name">{fullProfileName}</span>
                <span className="ag-user-role">Agent</span>
              </div>
            </div>
          </div>

          <div className="ag-sidebar-label" style={{ flexShrink: 0 }}>Navigation</div>
          <nav
            className="ag-sidebar-nav"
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
                className={({ isActive }) => `ag-sidebar-link ${isActive ? 'active' : ''}`}
              >
                <NavIcon name={item.icon} />
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>

          <div className="ag-sidebar-footer" style={{ flexShrink: 0 }}>
            <button
              type="button"
              className="ag-signout ag-sidebar-signout"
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
          className="ag-main"
          style={{
            marginLeft: isMobile ? 0 : `${sidebarWidth}px`,
            marginRight: 0,
            maxWidth: 'none',
          }}
        >
          <div style={{ width: '100%', maxWidth: '1200px', margin: '0 auto' }}>
            <Outlet context={{ displayName: fullProfileName, initials: profileInitials }} />
          </div>
        </main>
      </div>

      {/* LOGOUT CONFIRMATION MODAL */}
      {showLogoutModal && (
        <div
          className="ag-modal-overlay"
          style={{ zIndex: 60 }}
          onClick={() => !isLoggingOut && setShowLogoutModal(false)}
        >
          <div className="ag-modal small" onClick={(e) => e.stopPropagation()}>
            <div className="ag-modal-header">
              <h2 className="ag-modal-title">Confirm Sign Out</h2>
              <button
                type="button"
                className="ag-modal-close"
                disabled={isLoggingOut}
                onClick={() => setShowLogoutModal(false)}
              >
                ✕
              </button>
            </div>
            <div className="ag-modal-body">
              <p className="ag-dev-intro">
                Are you sure you want to sign out of your account?
              </p>
            </div>
            <div className="ag-modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
              <button
                type="button"
                className="ag-btn-outline"
                disabled={isLoggingOut}
                onClick={() => setShowLogoutModal(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="ag-btn-primary"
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
          className="ag-modal-overlay"
          style={{ zIndex: 60 }}
          onClick={() => setShowInfoModal(false)}
        >
          <div className="ag-modal small" onClick={(e) => e.stopPropagation()}>
            <div className="ag-modal-header">
              <h2 className="ag-modal-title">System Developers</h2>
              <button
                type="button"
                className="ag-modal-close"
                onClick={() => setShowInfoModal(false)}
              >
                ✕
              </button>
            </div>
            <div className="ag-modal-body">
              <p className="ag-dev-intro">
                Developed for Haruhay Realty. Connect with the development team on Facebook:
              </p>
              <ul className="ag-dev-list">
                {DEVELOPERS.map((dev) => (
                  <li key={dev.name} className="ag-dev-item">
                    <span className="ag-dev-name">{dev.name}</span>
                    <a
                      href={dev.facebook}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ag-btn-outline ag-dev-link"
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
            <div className="ag-modal-footer">
              <button
                type="button"
                className="ag-btn-primary"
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