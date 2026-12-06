import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Building2, ExternalLink, LogOut, Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import NotificationBell from '../components/NotificationBell';

export default function DashboardLayout({
  title,
  navItems,
  activeTab,
  onSelectTab,
  children,
}) {
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="dashboard-shell">
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div
          className="sidebar-header"
          style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
        >
          <Link to="/" className="brand" style={{ color: '#fff' }}>
            <span
              className="brand-badge"
              style={{ background: 'var(--green-600)' }}
            >
              <Building2 size={18} />
            </span>
            <span>
              CivicPulse
              <span className="brand-sub" style={{ color: '#6ee7b7' }}>
                {user?.role} Portal
              </span>
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="mobile-menu-btn"
            style={{ color: '#fff', borderColor: 'rgba(255,255,255,0.2)' }}
          >
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-nav">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                className={`sidebar-link ${activeTab === item.id ? 'active' : ''}`}
                onClick={() => {
                  onSelectTab(item.id);
                  setSidebarOpen(false);
                }}
              >
                {Icon && <Icon size={18} />}
                <span>{item.label}</span>
              </button>
            );
          })}

          <div
            style={{
              marginTop: 'auto',
              paddingTop: 16,
              borderTop: '1px solid rgba(255,255,255,0.1)',
              display: 'grid',
              gap: 4,
            }}
          >
            <Link to="/report" className="sidebar-link">
              <ExternalLink size={17} />
              <span>Report Problem</span>
            </Link>
            <Link to="/" className="sidebar-link">
              <ExternalLink size={17} />
              <span>Public Portal</span>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="sidebar-link"
              style={{ color: '#fca5a5' }}
            >
              <LogOut size={17} />
              <span>Sign Out</span>
            </button>
          </div>
        </nav>
      </aside>

      <div className="dashboard-main">
        <header className="dashboard-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setSidebarOpen((prev) => !prev)}
              aria-label="Open Sidebar"
            >
              <Menu size={20} />
            </button>
            <h2 style={{ fontSize: '1.15rem', fontWeight: 700 }}>{title}</h2>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <NotificationBell />
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '0.88rem', fontWeight: 600, color: 'var(--navy-900)' }}>
                {user?.name}
              </div>
              <div style={{ fontSize: '0.74rem', color: 'var(--slate-500)', textTransform: 'capitalize' }}>
                {user?.role}
                {user?.department?.name ? ` • ${user.department.name}` : ''}
              </div>
            </div>
          </div>
        </header>

        <main className="dashboard-content">{children}</main>
      </div>
    </div>
  );
}
