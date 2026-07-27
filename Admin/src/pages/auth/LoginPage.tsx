import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, User, Eye, EyeOff } from 'lucide-react';
import { Icon } from '@iconify/react';
import { useAuth } from '../../contexts/AuthContext';
import { authApi } from '../../api/admin.api';

export default function AdminLoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd]   = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError]       = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault(); setError(''); setIsLoading(true);
    try {
      const res = await authApi.login(username, password);
      login(res.data.data!.token);
      navigate('/dashboard', { replace: true });
    } catch {
      setError('Invalid admin credentials.');
    } finally { setIsLoading(false); }
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-card__brand">
          <Icon icon="mdi:atom" width={48} className="login-card__icon" />
          <h1 className="login-card__title">Xenon Society</h1>
          <p className="login-card__subtitle">Admin Panel</p>
        </div>

        <form className="login-card__form" onSubmit={handleSubmit} noValidate>
          {error && <div className="alert alert--error" role="alert">{error}</div>}

          <div className="admin-field">
            <label htmlFor="admin-username" className="admin-field__label">Username</label>
            <div className="admin-field__icon-wrap">
              <User size={16} className="admin-field__icon" />
              <input id="admin-username" type="text" className="admin-field__input admin-field__input--icon"
                placeholder="Admin username" value={username}
                onChange={(e) => setUsername(e.target.value)} required autoComplete="username" />
            </div>
          </div>

          <div className="admin-field">
            <label htmlFor="admin-password" className="admin-field__label">Password</label>
            <div className="admin-field__icon-wrap">
              <Lock size={16} className="admin-field__icon" />
              <input id="admin-password" type={showPwd ? 'text' : 'password'}
                className="admin-field__input admin-field__input--icon"
                placeholder="••••••••" value={password}
                onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" />
              <button type="button" className="admin-field__toggle" onClick={() => setShowPwd((v) => !v)} aria-label="Toggle password">
                {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <button id="admin-login-submit" type="submit" className="btn btn--primary btn--full" disabled={isLoading}>
            {isLoading ? <span className="btn__spinner btn__spinner--dark" /> : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );
}
