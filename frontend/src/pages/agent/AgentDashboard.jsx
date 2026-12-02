// src/pages/agent/AgentDashboard.jsx
import { useState, useMemo, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import axiosClient from '../../api/axiosClient';

// --- ICONS ---
const SearchIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
);
const MapPinIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#118249" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
);
const LogOutIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#118249" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
);
const CloseIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
);

// Helper to format currency
const formatPrice = (amount) => {
  if (!amount) return '₱0';
  return new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP', minimumFractionDigits: 0 }).format(amount);
};

export default function AgentDashboard() {
  const { signOut } = useAuth();

  // Database State
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filter State
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  
  // Modal State
  const [selectedProperty, setSelectedProperty] = useState(null);

  // Fetch data from backend
  useEffect(() => {
    const fetchProperties = async () => {
      try {
        setLoading(true);
        const { data } = await axiosClient.get('/properties');
        const propertyData = Array.isArray(data) ? data : data.data || [];
        setProperties(propertyData);
        setError(null);
      } catch (err) {
        console.error("Failed to fetch properties:", err);
        setError(err.message || 'Failed to load properties. Please check your connection.');
      } finally {
        setLoading(false);
      }
    };

    fetchProperties();
  }, []);

  // Filter logic
  const filteredProperties = useMemo(() => {
    return properties.filter((prop) => {
      const title = (prop.title_no || '').toLowerCase();
      const location = (prop.location || '').toLowerCase();
      const searchLower = search.toLowerCase();

      const matchesSearch = title.includes(searchLower) || location.includes(searchLower);
      const matchesStatus = statusFilter === 'all' || prop.status === statusFilter;
      
      return matchesSearch && matchesStatus;
    });
  }, [properties, search, statusFilter]);

  const availableCount = properties.filter(p => p.status === 'available').length;
  const reservedCount = properties.filter(p => p.status === 'reserved').length;

  return (
    <div className="agent-dashboard-wrapper">
      <style>{`
        .agent-dashboard-wrapper {
          --primary: #118249;
          --gold: #b8934a;
          --bg: #f4f8f0;
          --card-bg: #ffffff;
          --text-dark: #1f2937;
          --text-light: #6b7280;
          min-height: 100vh;
          background-color: var(--bg);
          font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
          color: var(--text-dark);
        }

        /* --- NAVBAR --- */
        .ad-navbar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 16px 24px;
          background: var(--card-bg);
          box-shadow: 0 2px 10px rgba(0,0,0,0.03);
        }
        .ad-nav-left {
          display: flex;
          align-items: center;
          gap: 12px; /* Space between logo and text */
        }
        .ad-logo-img {
          height: 50px;
          display: block;
        }
        .ad-brand-text {
          display: flex;
          flex-direction: column;
          align-items: flex-start; /* Forces left alignment inside the flex column */
          line-height: 1.1;
        }
        .ad-brand-title {
          font-size: 24px;
          font-weight: 900;
          color: #103b26;
          letter-spacing: -0.5px;
        }
        .ad-brand-subtitle {
          font-size: 18px;
          font-weight: 700;
          color: var(--gold);
          letter-spacing: 2px;
        }

        .ad-nav-right {
          display: flex;
          align-items: center;
          gap: 24px;
        }
        
        .ad-profile {
          display: flex;
          align-items: center;
          gap: 12px;
          background: #eaf2e6;
          padding: 6px 16px 6px 6px;
          border-radius: 8px;
        }
        .ad-avatar {
          width: 36px;
          height: 36px;
          background: var(--primary);
          color: white;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: bold;
          font-size: 14px;
        }
        .ad-user-info { display: flex; flex-direction: column; text-align: left; }
        .ad-user-name { font-weight: 600; font-size: 14px; line-height: 1.2; }
        .ad-user-role { font-size: 12px; color: var(--text-light); }
        
        .ad-signout {
          display: flex;
          align-items: center;
          gap: 8px;
          background: none;
          border: none;
          color: var(--primary);
          font-weight: 600;
          font-size: 14px;
          cursor: pointer;
          font-family: inherit;
        }
        .ad-signout:hover { text-decoration: underline; }

        /* --- MAIN CONTAINER --- */
        .ad-main {
          max-width: 1200px;
          margin: 0 auto;
          padding: 32px 24px;
        }

        /* --- HEADER --- */
        .ad-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          margin-bottom: 24px;
          flex-wrap: wrap;
          gap: 16px;
          text-align: left; /* Ensures left alignment */
        }
        .ad-subtitle {
          font-size: 13px;
          font-weight: 700;
          color: #8e9983;
          letter-spacing: 0.5px;
          text-transform: uppercase;
          margin-bottom: 4px;
          text-align: left;
        }
        .ad-title {
          font-size: 28px;
          font-weight: 800;
          color: var(--primary);
          margin: 0;
          text-align: left;
        }
        .ad-stats { display: flex; gap: 12px; }
        .ad-stat-pill {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 6px 16px;
          border-radius: 20px;
          font-size: 14px;
          font-weight: 600;
          border: 1px solid;
        }
        .ad-stat-pill.available { background: #eaf2e6; border-color: #c8e6c9; color: #2e7d32; }
        .ad-stat-pill.reserved { background: #fef3c7; border-color: #fde68a; color: #b45309; }
        .ad-dot { width: 8px; height: 8px; border-radius: 50%; }
        .ad-stat-pill.available .ad-dot { background: #4caf50; }
        .ad-stat-pill.reserved .ad-dot { background: #f59e0b; }

        /* --- FILTER CARD --- */
        .ad-filters-container {
          background: var(--card-bg);
          border-radius: 12px;
          padding: 20px;
          box-shadow: 0 4px 12px rgba(0,0,0,0.02);
          margin-bottom: 24px;
          text-align: left;
        }
        .ad-filters-grid {
          display: grid;
          grid-template-columns: 2fr 1fr 1fr 1fr;
          gap: 16px;
          margin-bottom: 16px;
        }
        .ad-filter-group { display: flex; flex-direction: column; gap: 6px; align-items: flex-start; }
        .ad-filter-label {
          font-size: 11px;
          font-weight: 700;
          color: #4b5563;
          letter-spacing: 0.5px;
          text-align: left;
        }
        .ad-input-wrapper {
          display: flex;
          align-items: center;
          background: #f9fafb;
          border: 1px solid #e5e7eb;
          border-radius: 8px;
          padding: 0 12px;
          width: 100%;
        }
        .ad-input-wrapper input {
          border: none;
          background: transparent;
          padding: 10px;
          width: 100%;
          font-family: inherit;
          font-size: 14px;
          outline: none;
        }
        .ad-select {
          padding: 10px 12px;
          background: #f9fafb;
          border: 1px solid #e5e7eb;
          border-radius: 8px;
          font-family: inherit;
          font-size: 14px;
          color: var(--text-dark);
          outline: none;
          cursor: pointer;
          appearance: none;
          width: 100%;
          background-image: url("data:image/svg+xml;charset=UTF-8,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%236b7280' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3e%3cpolyline points='6 9 12 15 18 9'%3e%3c/polyline%3e%3c/svg%3e");
          background-repeat: no-repeat;
          background-position: right 12px center;
          background-size: 16px;
        }

        .ad-filter-footer {
          display: flex;
          justify-content: space-between;
          align-items: center;
          border-top: 1px solid #f3f4f6;
          padding-top: 16px;
          flex-wrap: wrap;
          gap: 12px;
        }
        .ad-showing-text { font-size: 14px; color: var(--text-light); }
        
        .ad-pill-group { display: flex; gap: 8px; align-items: center; }
        .ad-pill {
          padding: 6px 16px;
          border-radius: 20px;
          border: none;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          background: transparent;
          color: var(--text-light);
          font-family: inherit;
          transition: all 0.2s;
        }
        .ad-pill.active {
          background: #eaf2e6;
          color: var(--primary);
        }
        .ad-reset-btn {
          display: flex;
          align-items: center;
          gap: 6px;
          background: none;
          border: none;
          color: #374151;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          font-family: inherit;
        }
        .ad-reset-btn:hover { color: var(--primary); }

        /* --- PROPERTY GRID --- */
        .ad-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
          gap: 20px;
          text-align: left;
        }
        .ad-card {
          background: var(--card-bg);
          border-radius: 12px;
          overflow: hidden;
          box-shadow: 0 4px 12px rgba(0,0,0,0.04);
          transition: transform 0.2s, box-shadow 0.2s;
          display: flex;
          flex-direction: column;
          cursor: pointer;
        }
        .ad-card:hover {
          transform: translateY(-4px);
          box-shadow: 0 8px 24px rgba(0,0,0,0.08);
        }
        .ad-card-img-wrapper {
          position: relative;
          height: 160px;
          background-color: #e5e7eb;
        }
        .ad-card-img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }
        .ad-badge {
          position: absolute;
          top: 12px;
          left: 12px;
          padding: 4px 12px;
          border-radius: 20px;
          font-size: 12px;
          font-weight: 700;
          display: flex;
          align-items: center;
          gap: 6px;
          backdrop-filter: blur(4px);
          text-transform: capitalize;
        }
        .ad-badge.available { background: rgba(234, 242, 230, 0.95); color: #2e7d32; }
        .ad-badge.reserved { background: rgba(254, 243, 199, 0.95); color: #b45309; }
        .ad-badge.sold { background: rgba(243, 244, 246, 0.95); color: #374151; }

        .ad-card-content { padding: 16px; display: flex; flex-direction: column; flex: 1; }
        
        .ad-card-top-row {
          display: flex;
          justify-content: space-between;
          margin-bottom: 12px;
        }
        .ad-tag {
          background: #eaf2e6;
          color: var(--primary);
          padding: 4px 10px;
          border-radius: 6px;
          font-size: 12px;
          font-weight: 700;
        }
        .ad-area-tag {
          background: #eaf2e6;
          color: var(--primary);
          padding: 4px 10px;
          border-radius: 6px;
          font-size: 12px;
          font-weight: 600;
        }

        .ad-location {
          display: flex;
          align-items: flex-start;
          gap: 8px;
          font-size: 13px;
          color: var(--text-dark);
          line-height: 1.4;
          margin-bottom: 16px;
          flex: 1;
        }
        .ad-location svg { flex-shrink: 0; margin-top: 2px; }

        .ad-card-bottom-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        .ad-price {
          font-size: 16px;
          font-weight: 800;
          color: var(--primary);
        }

        /* --- MODAL OVERLAY --- */
        .ad-modal-overlay {
          position: fixed;
          inset: 0;
          background: rgba(15, 23, 42, 0.6);
          backdrop-filter: blur(4px);
          display: flex;
          justify-content: center;
          align-items: center;
          z-index: 999;
          padding: 20px;
          animation: fadeIn 0.2s ease-out;
        }
        .ad-modal {
          background: white;
          border-radius: 16px;
          width: 100%;
          max-width: 600px;
          max-height: 90vh;
          overflow-y: auto;
          position: relative;
          box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
          animation: slideUp 0.3s ease-out;
          text-align: left;
        }
        .ad-modal-close {
          position: absolute;
          top: 16px;
          right: 16px;
          background: white;
          border: none;
          border-radius: 50%;
          width: 32px;
          height: 32px;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          box-shadow: 0 2px 8px rgba(0,0,0,0.1);
          z-index: 10;
        }
        .ad-modal-close:hover { background: #f3f4f6; }
        .ad-modal-img {
          width: 100%;
          height: 250px;
          object-fit: cover;
          background-color: #e5e7eb;
        }
        .ad-modal-body {
          padding: 24px;
        }
        .ad-modal-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: 16px;
        }
        .ad-modal-title {
          font-size: 24px;
          font-weight: 800;
          color: var(--primary);
          margin: 0 0 4px 0;
        }
        .ad-modal-subtitle {
          font-size: 14px;
          color: var(--text-light);
          display: flex;
          align-items: center;
          gap: 6px;
        }
        .ad-modal-price {
          font-size: 24px;
          font-weight: 800;
          color: var(--primary);
        }
        
        .ad-modal-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 16px;
          margin: 24px 0;
          background: #f9fafb;
          padding: 16px;
          border-radius: 12px;
        }
        .ad-modal-data-label {
          font-size: 12px;
          color: var(--text-light);
          font-weight: 600;
          text-transform: uppercase;
          margin-bottom: 4px;
        }
        .ad-modal-data-value {
          font-size: 15px;
          font-weight: 600;
          color: var(--text-dark);
        }

        .ad-modal-section-title {
          font-size: 16px;
          font-weight: 700;
          color: var(--text-dark);
          margin-bottom: 8px;
          border-bottom: 1px solid #e5e7eb;
          padding-bottom: 8px;
        }
        .ad-modal-desc {
          font-size: 14px;
          color: #4b5563;
          line-height: 1.6;
          margin-bottom: 24px;
        }
        .ad-modal-features {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }
        .ad-feature-tag {
          background: #eaf2e6;
          color: var(--primary);
          padding: 6px 12px;
          border-radius: 6px;
          font-size: 13px;
          font-weight: 600;
          text-transform: capitalize;
        }

        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes slideUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }

        /* --- MOBILE RESPONSIVENESS --- */
        @media (max-width: 768px) {
          .ad-navbar { padding: 12px 16px; }
          .ad-nav-right { gap: 12px; }
          .ad-profile { padding: 4px; background: transparent; }
          .ad-user-info { display: none; }
          .ad-signout span { display: none; }
          .ad-brand-title { font-size: 20px; }
          .ad-brand-subtitle { font-size: 14px; }
          
          .ad-main { padding: 24px 16px; }
          .ad-header { flex-direction: column; align-items: flex-start; gap: 12px; }
          .ad-title { font-size: 24px; }
          
          .ad-filters-grid { grid-template-columns: 1fr; }
          .ad-filter-footer { flex-direction: column; align-items: flex-start; }
          .ad-pill-group { width: 100%; overflow-x: auto; padding-bottom: 4px; }
          .ad-grid { grid-template-columns: 1fr; }
          
          .ad-modal-grid { grid-template-columns: 1fr; }
          .ad-modal-header { flex-direction: column; gap: 12px; }
        }
      `}</style>

      {/* NAVBAR */}
      <nav className="ad-navbar">
        <div className="ad-nav-left">
          {/* Replace with your actual logo image path */}
          <img src="../src/assets/images/Logo.png" alt="Haruhay Logo" className="ad-logo-img" />
          
          <div className="ad-brand-text">
            <span className="ad-brand-title">HARUHAY</span>
            <span className="ad-brand-subtitle">REALTY</span>
          </div>
        </div>
        <div className="ad-nav-right">
          <div className="ad-profile">
            <div className="ad-avatar">JM</div>
            <div className="ad-user-info">
              <span className="ad-user-name">Jade Mark Caincay</span>
              <span className="ad-user-role">Agent</span>
            </div>
          </div>
          <button className="ad-signout" onClick={signOut}>
            <LogOutIcon />
            <span>Sign Out</span>
          </button>
        </div>
      </nav>

      {/* MAIN CONTENT */}
      <main className="ad-main">
        {/* HEADER */}
        <header className="ad-header">
          <div>
            <div className="ad-subtitle">Agent Dashboard</div>
            <h1 className="ad-title">Welcome back, Jade Mark!</h1>
          </div>
          <div className="ad-stats">
            <div className="ad-stat-pill available">
              <div className="ad-dot"></div>
              Available: {availableCount}
            </div>
            <div className="ad-stat-pill reserved">
              <div className="ad-dot"></div>
              Reserved: {reservedCount}
            </div>
          </div>
        </header>

        {/* FILTERS */}
        <section className="ad-filters-container">
          <div className="ad-filters-grid">
            <div className="ad-filter-group">
              <label className="ad-filter-label">SEARCH PROPERTY</label>
              <div className="ad-input-wrapper">
                <SearchIcon />
                <input 
                  type="text" 
                  placeholder="Title No. or Property Name.." 
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </div>
            <div className="ad-filter-group">
              <label className="ad-filter-label">LOCATION</label>
              <select className="ad-select">
                <option>All Locations</option>
              </select>
            </div>
            <div className="ad-filter-group">
              <label className="ad-filter-label">PRICE</label>
              <select className="ad-select">
                <option>All Price Ranges</option>
              </select>
            </div>
            <div className="ad-filter-group">
              <label className="ad-filter-label">STATUS</label>
              <select className="ad-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                <option value="all">All Status</option>
                <option value="available">Available</option>
                <option value="reserved">Reserved</option>
                <option value="sold">Sold</option>
              </select>
            </div>
          </div>
          
          <div className="ad-filter-footer">
            <span className="ad-showing-text">
              Showing <b>{filteredProperties.length}</b> out of <b>{properties.length}</b> properties
            </span>
            <div className="ad-pill-group">
              <button className={`ad-pill ${statusFilter === 'all' ? 'active' : ''}`} onClick={() => setStatusFilter('all')}>All</button>
              <button className={`ad-pill ${statusFilter === 'available' ? 'active' : ''}`} onClick={() => setStatusFilter('available')}>Available</button>
              <button className={`ad-pill ${statusFilter === 'reserved' ? 'active' : ''}`} onClick={() => setStatusFilter('reserved')}>Reserved</button>
              <button className="ad-reset-btn" onClick={() => { setSearch(''); setStatusFilter('all'); }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>
                Reset Filters
              </button>
            </div>
          </div>
        </section>

        {/* GRID */}
        <section className="ad-grid">
          {loading ? (
            <div style={{ padding: '40px', textAlign: 'center', gridColumn: '1 / -1', color: '#6b7280' }}>
              Loading properties from database...
            </div>
          ) : error ? (
            <div style={{ padding: '40px', textAlign: 'center', gridColumn: '1 / -1', color: '#dc2626' }}>
              {error}
            </div>
          ) : filteredProperties.length === 0 ? (
            <div style={{ padding: '40px', textAlign: 'center', gridColumn: '1 / -1', color: '#6b7280' }}>
              No properties found matching your filters.
            </div>
          ) : (
            filteredProperties.map((prop) => (
              <div 
                key={prop.id} 
                className="ad-card"
                onClick={() => setSelectedProperty(prop)}
              >
                <div className="ad-card-img-wrapper">
                  <img 
                    src={prop.property_photos?.[0]?.file_url || 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?q=80&w=800&auto=format&fit=crop'} 
                    alt={prop.title_no} 
                    className="ad-card-img" 
                  />
                  <div className={`ad-badge ${prop.status}`}>
                    <div className="ad-dot" style={{ background: prop.status === 'available' ? '#2e7d32' : prop.status === 'reserved' ? '#b45309' : '#374151' }}></div>
                    {prop.status}
                  </div>
                </div>
                <div className="ad-card-content">
                  <div className="ad-card-top-row">
                    <span className="ad-tag">{prop.title_no}</span>
                    <span className="ad-area-tag">{Number(prop.area_sqm).toLocaleString()} sqm.</span>
                  </div>
                  <div className="ad-location">
                    <MapPinIcon />
                    {prop.location}
                  </div>
                  <div className="ad-card-bottom-row">
                    <span className="ad-price">{formatPrice(prop.asking_price)}</span>
                  </div>
                </div>
              </div>
            ))
          )}
        </section>
      </main>

      {/* MODAL OVERLAY */}
      {selectedProperty && (
        <div className="ad-modal-overlay" onClick={() => setSelectedProperty(null)}>
          <div className="ad-modal" onClick={(e) => e.stopPropagation()}>
            <button className="ad-modal-close" onClick={() => setSelectedProperty(null)}>
              <CloseIcon />
            </button>
            
            <img 
              src={selectedProperty.property_photos?.[0]?.file_url || 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?q=80&w=800&auto=format&fit=crop'} 
              alt={selectedProperty.title_no} 
              className="ad-modal-img" 
            />
            
            <div className="ad-modal-body">
              <div className="ad-modal-header">
                <div>
                  <h2 className="ad-modal-title">{selectedProperty.title_no}</h2>
                  <div className="ad-modal-subtitle">
                    <MapPinIcon />
                    {selectedProperty.location}
                  </div>
                </div>
                <div className="ad-modal-price">
                  {formatPrice(selectedProperty.asking_price)}
                </div>
              </div>

              <div className="ad-modal-grid">
                <div>
                  <div className="ad-modal-data-label">Status</div>
                  <div className="ad-modal-data-value" style={{ textTransform: 'capitalize' }}>
                    {selectedProperty.status}
                  </div>
                </div>
                <div>
                  <div className="ad-modal-data-label">Area Size</div>
                  <div className="ad-modal-data-value">{Number(selectedProperty.area_sqm).toLocaleString()} sqm.</div>
                </div>
                <div>
                  <div className="ad-modal-data-label">Block No.</div>
                  <div className="ad-modal-data-value">{selectedProperty.block_no || 'N/A'}</div>
                </div>
                <div>
                  <div className="ad-modal-data-label">Lot No.</div>
                  <div className="ad-modal-data-value">{selectedProperty.lot_no || 'N/A'}</div>
                </div>
              </div>

              <div className="ad-modal-section-title">Description</div>
              <div className="ad-modal-desc">
                {selectedProperty.description || 'No description provided for this property.'}
              </div>

              {selectedProperty.features && Object.keys(selectedProperty.features).length > 0 && (
                <>
                  <div className="ad-modal-section-title">Features</div>
                  <div className="ad-modal-features">
                    {Object.entries(selectedProperty.features).map(([key, value]) => (
                      <span key={key} className="ad-feature-tag">
                        {key}: {String(value)}
                      </span>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}