import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Hash, Lock, Eye, EyeOff } from 'lucide-react';
import { Icon } from '@iconify/react';
import { useAuth } from '../../contexts/AuthContext';
import { authApi } from '../../api/auth.api';

export default function JudgeLoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [judgeId, setJudgeId]   = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd]   = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError]       = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setIsLoading(true);
    try {
      const res = await authApi.login(judgeId.trim().toUpperCase(), password);
      const { token, judge } = res.data.data!;
      login(token, judge);
      navigate('/dashboard', { replace: true });
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })
        .response?.data?.error ?? 'Invalid credentials. Please try again.';
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="auth-page auth-page--judge">
      <div className="auth-header">
        <div className="auth-logo">
          <Icon icon="mdi:atom" width={40} className="auth-logo__icon" />
          <span className="auth-logo__name">Xenon Society</span>
        </div>
        <h1 className="auth-title">Judge Portal</h1>
        <p className="auth-subtitle">Sign in with your judge credentials</p>
      </div>

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        {error && <div className="alert alert--error" role="alert">{error}</div>}

        <div className="field">
          <label htmlFor="judge-id" className="field__label">Judge ID</label>
          <div className="field__input-wrap">
            <Hash size={16} className="field__icon" />
            <input
              id="judge-id"
              type="text"
              className="field__input field__input--mono"
              placeholder="JDG-2025-001"
              value={judgeId}
              onChange={(e) => setJudgeId(e.target.value)}
              required
              autoCapitalize="characters"
              autoComplete="username"
            />
          </div>
        </div>

        <div className="field">
          <label htmlFor="judge-password" className="field__label">Password</label>
          <div className="field__input-wrap">
            <Lock size={16} className="field__icon" />
            <input
              id="judge-password"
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
          id="judge-login-submit"
          type="submit"
          className="btn btn--amber btn--full"
          disabled={isLoading}
        >
          {isLoading ? <span className="btn__spinner" /> : 'Sign In to Judge Portal'}
        </button>
      </form>

      <p className="auth-note">
        Credentials are provided by the Xenon Society admin team.
      </p>
    </div>
  );
}
