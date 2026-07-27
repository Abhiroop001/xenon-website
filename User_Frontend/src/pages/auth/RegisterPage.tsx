import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, Mail, Lock, Phone, MapPin, Calendar, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { authApi } from '../../api/auth.api';

export default function RegisterPage() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [form, setForm] = useState({
    fullName: '', email: '', password: '', confirmPassword: '',
    age: '', phone: '', address: '',
  });
  const [showPwd, setShowPwd]   = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError]       = useState('');

  const update = (key: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setIsLoading(true);
    try {
      const res = await authApi.register({
        ...form,
        age: parseInt(form.age, 10),
      });
      const { token, user } = res.data.data!;
      login(token, user);
      navigate('/dashboard', { replace: true });
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })
        .response?.data?.error ?? 'Registration failed. Please try again.';
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }

  const fields = [
    { id: 'reg-name',    key: 'fullName', label: 'Full Name',  type: 'text',     icon: User,     placeholder: 'Your full name'       },
    { id: 'reg-email',   key: 'email',    label: 'Email',      type: 'email',    icon: Mail,     placeholder: 'you@example.com'      },
    { id: 'reg-age',     key: 'age',      label: 'Age',        type: 'number',   icon: Calendar, placeholder: 'Your age'             },
    { id: 'reg-phone',   key: 'phone',    label: 'Phone',      type: 'tel',      icon: Phone,    placeholder: '+91 00000 00000'      },
  ] as const;

  return (
    <div className="auth-page auth-page--scroll">
      <div className="auth-header">
        <h1 className="auth-title">Create account</h1>
        <p className="auth-subtitle">Join Xenon Society</p>
      </div>

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        {error && <div className="alert alert--error" role="alert">{error}</div>}

        {fields.map(({ id, key, label, type, icon: Icon, placeholder }) => (
          <div key={id} className="field">
            <label htmlFor={id} className="field__label">{label}</label>
            <div className="field__input-wrap">
              <Icon size={16} className="field__icon" />
              <input
                id={id}
                type={type}
                className="field__input"
                placeholder={placeholder}
                value={form[key as keyof typeof form]}
                onChange={update(key)}
                required
              />
            </div>
          </div>
        ))}

        <div className="field">
          <label htmlFor="reg-address" className="field__label">Address</label>
          <div className="field__input-wrap field__input-wrap--textarea">
            <MapPin size={16} className="field__icon field__icon--top" />
            <textarea
              id="reg-address"
              className="field__input field__input--textarea"
              placeholder="Your full address"
              value={form.address}
              onChange={update('address')}
              rows={2}
              required
            />
          </div>
        </div>

        {(['password', 'confirmPassword'] as const).map((key) => (
          <div key={key} className="field">
            <label htmlFor={`reg-${key}`} className="field__label">
              {key === 'password' ? 'Password' : 'Confirm Password'}
            </label>
            <div className="field__input-wrap">
              <Lock size={16} className="field__icon" />
              <input
                id={`reg-${key}`}
                type={showPwd ? 'text' : 'password'}
                className="field__input"
                placeholder="••••••••"
                value={form[key]}
                onChange={update(key)}
                required
                minLength={8}
                autoComplete={key === 'password' ? 'new-password' : 'off'}
              />
              {key === 'password' && (
                <button
                  type="button"
                  className="field__toggle"
                  onClick={() => setShowPwd((v) => !v)}
                  aria-label={showPwd ? 'Hide password' : 'Show password'}
                >
                  {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              )}
            </div>
          </div>
        ))}

        <button
          id="register-submit"
          type="submit"
          className="btn btn--primary btn--full"
          disabled={isLoading}
        >
          {isLoading ? <span className="btn__spinner" /> : 'Create Account'}
        </button>
      </form>

      <p className="auth-footer">
        Already have an account? <Link to="/login" className="auth-footer__link">Sign in</Link>
      </p>
    </div>
  );
}
