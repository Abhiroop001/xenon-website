import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff } from 'lucide-react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { useAuth } from '../../contexts/AuthContext';
import { authApi } from '../../api/auth.api';

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();

  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd]   = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError]       = useState('');

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const error = params.get('error');
    if (error === 'oauth_failed') {
      toast.error('Google login was cancelled or failed.');
    } else if (error === 'oauth_missing_data') {
      toast.error('Could not retrieve account details from Google.');
    }
  }, [location]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setIsLoading(true);
    try {
      const res = await authApi.login({ email, password });
      const { token, user } = res.data.data!;
      login(token, user);
      navigate('/dashboard', { replace: true });
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })
        .response?.data?.error ?? 'Login failed. Please try again.';
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-header">
        <div className="auth-logo">
          <Icon icon="mdi:atom" width={40} className="auth-logo__icon" />
          <span className="auth-logo__name">Xenon Society</span>
        </div>
        <h1 className="auth-title">Welcome back</h1>
        <p className="auth-subtitle">Sign in to your account</p>
      </div>

      <button
        type="button"
        className="btn btn--google"
        onClick={() => authApi.googleOAuth()}
      >
        <Icon icon="flat-color-icons:google" width={20} />
        Continue with Google
      </button>

      <div className="auth-divider"><span>or</span></div>

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        {error && <div className="alert alert--error" role="alert">{error}</div>}

        <div className="field">
          <label htmlFor="login-email" className="field__label">Email</label>
          <div className="field__input-wrap">
            <Mail size={16} className="field__icon" />
            <input
              id="login-email"
              type="email"
              className="field__input"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
          </div>
        </div>

        <div className="field">
          <label htmlFor="login-password" className="field__label">Password</label>
          <div className="field__input-wrap">
            <Lock size={16} className="field__icon" />
            <input
              id="login-password"
              type={showPwd ? 'text' : 'password'}
              className="field__input"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
            />
            <button
              type="button"
              className="field__toggle"
              onClick={() => setShowPwd((v) => !v)}
              aria-label={showPwd ? 'Hide password' : 'Show password'}
            >
              {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        <button
          id="login-submit"
          type="submit"
          className="btn btn--primary btn--full"
          disabled={isLoading}
        >
          {isLoading ? <span className="btn__spinner" /> : 'Sign In'}
        </button>
      </form>

      <p className="auth-footer">
        New here? <Link to="/register" className="auth-footer__link">Create an account</Link>
      </p>
    </div>
  );
}
