import { useAuth } from '../../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { LogOut, User } from 'lucide-react';

export default function ProfilePage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  return (
    <div className="page">
      <header className="page-header page-header--centered">
        <h1 className="page-title">Profile</h1>
      </header>

      <div className="profile-avatar-wrap">
        {user?.avatarUrl ? (
          <img src={user.avatarUrl} alt={user.fullName} className="profile-avatar" />
        ) : (
          <div className="profile-avatar profile-avatar--placeholder">
            <User size={40} />
          </div>
        )}
        <h2 className="profile-name">{user?.fullName}</h2>
        <p className="profile-email">{user?.email}</p>
      </div>

      <div className="profile-section">
        <button id="logout-btn" className="btn btn--danger btn--full" onClick={handleLogout}>
          <LogOut size={18} />
          Sign Out
        </button>
      </div>
    </div>
  );
}
