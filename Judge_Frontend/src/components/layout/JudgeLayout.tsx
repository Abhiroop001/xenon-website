import { Outlet, NavLink, useLocation } from 'react-router-dom';
import { LayoutDashboard, LogOut } from 'lucide-react';
import { Icon } from '@iconify/react';
import { useAuth } from '../../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';

export function JudgeLayout() {
  const { judge, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  return (
    <div className="mobile-shell">
      {/* Top header */}
      <header className="judge-header">
        <div className="judge-header__brand">
          <Icon icon="mdi:atom" width={22} className="judge-header__icon" />
          <span className="judge-header__title">Judge Panel</span>
        </div>
        <div className="judge-header__right">
          <span className="judge-header__id">{judge?.judgeId}</span>
          <button
            className="judge-header__logout"
            onClick={handleLogout}
            aria-label="Sign out"
            id="judge-logout-btn"
          >
            <LogOut size={18} />
          </button>
        </div>
      </header>

      <main className="mobile-content mobile-content--with-header">
        <Outlet />
      </main>

      <nav className="bottom-nav" aria-label="Judge navigation">
        <NavLink
          to="/dashboard"
          className={({ isActive }) =>
            `bottom-nav__item ${isActive || pathname === '/' ? 'bottom-nav__item--active' : ''}`
          }
        >
          <LayoutDashboard size={22} />
          <span className="bottom-nav__label">My Events</span>
        </NavLink>
      </nav>
    </div>
  );
}
