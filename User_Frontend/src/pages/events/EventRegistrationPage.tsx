import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ChevronLeft, User, Mail, Phone, MapPin, Calendar, CheckSquare } from 'lucide-react';
import { eventsApi } from '../../api/events.api';
import { registrationsApi } from '../../api/registrations.api';
import { useAuth } from '../../contexts/AuthContext';
import type { Event } from '../../types';

export default function EventRegistrationPage() {
  const { eventId } = useParams<{ eventId: string }>();
  const navigate    = useNavigate();
  const { user }    = useAuth();

  const [event, setEvent] = useState<Event | null>(null);
  const [accepted, setAccepted] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    fullName: user?.fullName ?? '',
    email:    user?.email ?? '',
    age:      '',
    phone:    '',
    address:  '',
  });

  useEffect(() => {
    if (!eventId) return;
    eventsApi.getById(eventId)
      .then((res) => setEvent(res.data.data ?? null))
      .catch(console.error)
      .finally(() => setIsLoading(false));
  }, [eventId]);

  const update = (key: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    if (!accepted) { setError('Please accept the terms to continue.'); return; }
    setError('');
    setIsSubmitting(true);
    try {
      await registrationsApi.register({
        eventId: eventId!,
        hasAcceptedTerms: true,
        formData: { ...form, age: parseInt(form.age, 10) },
      });
      navigate(`/events/${eventId}`, { replace: true });
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })
        .response?.data?.error ?? 'Registration failed.';
      setError(msg);
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isLoading) return <div className="page-loader"><div className="spinner" /></div>;

  return (
    <div className="page">
      <div className="page-topbar">
        <button className="back-btn" onClick={() => navigate(-1)} aria-label="Back">
          <ChevronLeft size={20} />
        </button>
        <h1 className="page-topbar__title">Register</h1>
      </div>

      {event && (
        <div className="reg-event-badge">
          <span className="reg-event-badge__name">{event.name}</span>
        </div>
      )}

      <form className="reg-form" onSubmit={handleRegister} noValidate>
        {error && <div className="alert alert--error" role="alert">{error}</div>}

        {[
          { id: 'reg-name',    key: 'fullName', label: 'Full Name',  type: 'text',   icon: User,    placeholder: 'Your full name'  },
          { id: 'reg-email',   key: 'email',    label: 'Email',      type: 'email',  icon: Mail,    placeholder: 'you@example.com' },
          { id: 'reg-age',     key: 'age',      label: 'Age',        type: 'number', icon: Calendar,placeholder: 'Your age'        },
          { id: 'reg-phone',   key: 'phone',    label: 'Phone',      type: 'tel',    icon: Phone,   placeholder: '+91 00000 00000' },
        ].map(({ id, key, label, type, icon: Icon, placeholder }) => (
          <div key={id} className="field">
            <label htmlFor={id} className="field__label">{label}</label>
            <div className="field__input-wrap">
              <Icon size={16} className="field__icon" />
              <input id={id} type={type} className="field__input"
                placeholder={placeholder} value={form[key as keyof typeof form]}
                onChange={update(key)} required />
            </div>
          </div>
        ))}

        <div className="field">
          <label htmlFor="reg-address" className="field__label">Address</label>
          <div className="field__input-wrap field__input-wrap--textarea">
            <MapPin size={16} className="field__icon field__icon--top" />
            <textarea id="reg-address" className="field__input field__input--textarea"
              placeholder="Your full address" value={form.address}
              onChange={update('address')} rows={2} required />
          </div>
        </div>

        {/* Terms checkbox */}
        <label className="terms-checkbox" htmlFor="accept-terms">
          <input
            id="accept-terms"
            type="checkbox"
            className="terms-checkbox__input"
            checked={accepted}
            onChange={(e) => setAccepted(e.target.checked)}
            required
          />
          <span className="terms-checkbox__box">
            {accepted && <CheckSquare size={16} />}
          </span>
          <span className="terms-checkbox__text">
            I have read the event guidelines and accept the participation terms.
          </span>
        </label>

        <button
          id="confirm-registration-btn"
          type="submit"
          className="btn btn--primary btn--full btn--large"
          disabled={isSubmitting || !accepted}
        >
          {isSubmitting ? <span className="btn__spinner" /> : 'Confirm Registration'}
        </button>
      </form>
    </div>
  );
}
