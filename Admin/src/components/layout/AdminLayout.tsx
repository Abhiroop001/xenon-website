import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, FolderOpen, CalendarDays, Users,
  Star, BarChart2, LogOut, UserPlus, ClipboardList, FileCheck,
} from 'lucide-react';
import { Icon } from '@iconify/react';
import { useAuth } from '../../contexts/AuthContext';

const NAV_ITEMS = [
  { to: '/dashboard',     icon: LayoutDashboard, label: 'Dashboard'     },
  { to: '/users',         icon: UserPlus,        label: 'Users'         },
  { to: '/programs',      icon: FolderOpen,      label: 'Programs'      },
  { to: '/events',        icon: CalendarDays,    label: 'Events'        },
  { to: '/registrations', icon: ClipboardList,   label: 'Registrations' },
  { to: '/submissions',   icon: FileCheck,       label: 'Submissions'   },
  { to: '/judges',        icon: Users,           label: 'Judges'        },
  { to: '/grading',       icon: Star,            label: 'Grading'       },
  { to: '/analytics',     icon: BarChart2,       label: 'Analytics'     },
] as const;

import { useState } from 'react';
import { adminApi } from '../../api/admin.api';
import toast from 'react-hot-toast';
import { RefreshCw } from 'lucide-react';

export function AdminLayout() {
  const { logout } = useAuth();
  const navigate   = useNavigate();
  const [isClearingCache, setIsClearingCache] = useState(false);

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  async function handleClearCache() {
    setIsClearingCache(true);
    try {
      const res = await adminApi.clearCache();
      toast.success(res.data.message || 'Redis cache cleared successfully!');
      window.location.reload();
    } catch {
      toast.error('Failed to clear Redis cache.');
    } finally {
      setIsClearingCache(false);
    }
  }

  return (
    <div className="admin-shell">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar__brand">
          <Icon icon="mdi:atom" width={28} className="sidebar__brand-icon" />
          <div>
            <p className="sidebar__brand-name">Xenon Society</p>
            <p className="sidebar__brand-sub">Admin Panel</p>
          </div>
        </div>

        <nav className="sidebar__nav" aria-label="Admin navigation">
          {NAV_ITEMS.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `sidebar__item ${isActive ? 'sidebar__item--active' : ''}`
              }
            >
              <Icon size={18} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        {/* Clear Redis Cache Button */}
        <button
          id="admin-clear-cache-btn"
          className="sidebar__item"
          style={{ margin: '0 var(--space-sm) var(--space-xs)', cursor: 'pointer', color: '#f59e0b' }}
          onClick={handleClearCache}
          disabled={isClearingCache}
          title="Clear Redis cache for smooth performance after editing/deleting events"
        >
          <RefreshCw size={18} style={{ animation: isClearingCache ? 'spin 0.8s linear infinite' : 'none' }} />
          <span>Clear Redis Cache</span>
        </button>

        <button
          id="admin-logout-btn"
          className="sidebar__logout"
          onClick={handleLogout}
        >
          <LogOut size={18} />
          Sign Out
        </button>
      </aside>

      {/* Main content */}
      <div className="admin-main">
        <main className="admin-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
