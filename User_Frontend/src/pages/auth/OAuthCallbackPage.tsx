import { useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import type { AuthUser } from '../../types';

export default function OAuthCallbackPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const token = params.get('token');
    const userStr = params.get('user');

    if (token && userStr) {
      try {
        const user: AuthUser = JSON.parse(decodeURIComponent(userStr));
        login(token, user);
        navigate('/dashboard', { replace: true });
      } catch (err) {
        console.error('Failed to parse OAuth user payload', err);
        navigate('/login?error=oauth_parse_failed', { replace: true });
      }
    } else {
      navigate('/login?error=oauth_missing_data', { replace: true });
    }
  }, [location, login, navigate]);

  return (
    <div className="page" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100dvh' }}>
      <div className="spinner" />
      <p style={{ marginLeft: '12px' }}>Completing login...</p>
    </div>
  );
}
