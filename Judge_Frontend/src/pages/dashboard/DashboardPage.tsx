import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, ChevronRight } from 'lucide-react';
import { Icon } from '@iconify/react';
import { useAuth } from '../../contexts/AuthContext';
import apiClient from '../../api/client';
import type { Event, ApiResponse } from '../../types';

const STATUS_LABELS: Record<string, string> = {
  upcoming: 'Upcoming', active: 'Open', grading: 'Grading', completed: 'Completed',
};
const STATUS_CLASS: Record<string, string> = {
  upcoming: 'badge--upcoming', active: 'badge--active',
  grading: 'badge--amber', completed: 'badge--completed',
};

export default function JudgeDashboard() {
  const { judge } = useAuth();
  const [events, setEvents]     = useState<Event[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Load events assigned to this judge via their profile
    apiClient.get<ApiResponse<{ assignedEvents: Event[] }>>('/auth/judge/me')
      .then((res) => setEvents(res.data.data?.assignedEvents ?? []))
      .catch(console.error)
      .finally(() => setIsLoading(false));
  }, []);

  if (isLoading) return <div className="page-loader"><div className="spinner" /></div>;

  const gradingEvents = events.filter((e) => e.status === 'grading');
  const otherEvents   = events.filter((e) => e.status !== 'grading');

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <p className="greeting__sub">Welcome back,</p>
          <h1 className="greeting__name">{judge?.fullName}</h1>
          <p className="dept-tag">{judge?.department}</p>
        </div>
      </header>

      {/* Grading required — highlighted */}
      {gradingEvents.length > 0 && (
        <section className="judge-section judge-section--alert">
          <h2 className="section-title section-title--amber">
            <Icon icon="mdi:alert-circle" width={16} />
            Grading Required ({gradingEvents.length})
          </h2>
          <div className="event-list">
            {gradingEvents.map((event) => (
              <Link
                key={event._id}
                to={`/events/${event._id}/submissions`}
                className="event-card event-card--grading"
                aria-label={`Grade ${event.name}`}
              >
                <div className="event-card__header">
                  <span className="badge badge--amber">Grading</span>
                  <span className="event-card__types">{event.allowedFileTypes?.join(' · ')}</span>
                </div>
                <h3 className="event-card__name">{event.name}</h3>
                <div className="event-card__footer">
                  <span className="event-card__date">
                    <Clock size={12} />
                    {new Date(event.endDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                  </span>
                  <ChevronRight size={16} className="event-card__arrow" />
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* All other assigned events */}
      <section className="judge-section">
        <h2 className="section-title">Assigned Events</h2>
        {otherEvents.length === 0 && gradingEvents.length === 0 ? (
          <div className="empty-state">
            <Icon icon="mdi:calendar-check-outline" width={56} className="empty-state__icon" />
            <p className="empty-state__title">No events assigned</p>
            <p className="empty-state__desc">Contact the admin if this seems incorrect.</p>
          </div>
        ) : otherEvents.length === 0 ? null : (
          <div className="event-list">
            {otherEvents.map((event) => (
              <Link
                key={event._id}
                to={`/events/${event._id}/submissions`}
                className="event-card"
                aria-label={`View ${event.name}`}
              >
                <div className="event-card__header">
                  <span className={`badge ${STATUS_CLASS[event.status] ?? ''}`}>
                    {STATUS_LABELS[event.status]}
                  </span>
                </div>
                <h3 className="event-card__name">{event.name}</h3>
                <div className="event-card__footer">
                  <span className="event-card__date">
                    <Clock size={12} />
                    {new Date(event.startDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                  </span>
                  <ChevronRight size={16} className="event-card__arrow" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
