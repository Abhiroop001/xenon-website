import { Outlet, NavLink, useLocation } from 'react-router-dom';
import { Home, Search, User } from 'lucide-react';

const NAV_ITEMS = [
  { to: '/dashboard', icon: Home,   label: 'Home'     },
  { to: '/programs',  icon: Search, label: 'Explore'  },
  { to: '/profile',   icon: User,   label: 'Profile'  },
] as const;

export function MobileLayout() {
  const { pathname } = useLocation();

  return (
    <div className="mobile-shell">
      <main className="mobile-content">
        <Outlet />
      </main>

      <nav className="bottom-nav" aria-label="Main navigation">
        {NAV_ITEMS.map(({ to, icon: Icon, label }) => {
          const isActive = pathname.startsWith(to);
          return (
            <NavLink
              key={to}
              to={to}
              className={`bottom-nav__item ${isActive ? 'bottom-nav__item--active' : ''}`}
              aria-current={isActive ? 'page' : undefined}
            >
              <Icon size={22} strokeWidth={isActive ? 2.5 : 1.8} />
              <span className="bottom-nav__label">{label}</span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
