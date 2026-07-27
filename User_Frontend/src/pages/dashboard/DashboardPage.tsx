import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Trophy, Clock, ChevronRight } from 'lucide-react';
import { Icon } from '@iconify/react';
import { useAuth } from '../../contexts/AuthContext';
import { userApi } from '../../api/user.api';
import type { UserDashboard, EventHistoryEntry } from '../../types';

const STATUS_LABELS: Record<string, string> = {
  upcoming:      'Upcoming',
  active:        'Open',
  grading:       'Grading',
  completed:     'Completed',
};

const STATUS_CLASS: Record<string, string> = {
  upcoming:  'badge--upcoming',
  active:    'badge--active',
  grading:   'badge--grading',
  completed: 'badge--completed',
};

function EventCard({ entry }: { entry: EventHistoryEntry }) {
  const event   = entry.eventId;
  const program = entry.programId;

  return (
    <Link
      to={`/events/${event._id}`}
      className="event-card"
      aria-label={`View ${event.name}`}
    >
      <div className="event-card__header">
        <div className="event-card__program-badge">
          <Icon icon="mdi:layers" width={12} />
          {program.name}
        </div>
        <span className={`badge ${STATUS_CLASS[event.status] ?? ''}`}>
          {STATUS_LABELS[event.status] ?? event.status}
        </span>
      </div>

      <h3 className="event-card__name">{event.name}</h3>

      {(entry.standing !== null || entry.totalScore !== null) && (
        <div className="event-card__stats">
          {entry.standing !== null && (
            <span className="event-card__stat">
              <Trophy size={13} />
              Rank #{entry.standing}
            </span>
          )}
          {entry.totalScore !== null && (
            <span className="event-card__stat">
              Score: {entry.totalScore}
            </span>
          )}
        </div>
      )}

      <div className="event-card__footer">
        <span className="event-card__date">
          <Clock size={12} />
          {new Date(event.startDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
        </span>
        <ChevronRight size={16} className="event-card__arrow" />
      </div>
    </Link>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [dashboard, setDashboard] = useState<UserDashboard | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    userApi.getMe()
      .then((res) => setDashboard(res.data.data ?? null))
      .catch(console.error)
      .finally(() => setIsLoading(false));
  }, []);

  if (isLoading) {
    return (
      <div className="page-loader">
        <div className="spinner" aria-label="Loading dashboard" />
      </div>
    );
  }

  const hasHistory = (dashboard?.eventHistory?.length ?? 0) > 0;

  return (
    <div className="page dashboard-page">
      {/* Greeting */}
      <header className="page-header">
        <div className="greeting">
          <p className="greeting__sub">Hello,</p>
          <h1 className="greeting__name">{user?.fullName ?? 'Participant'}</h1>
        </div>
        {user?.avatarUrl && (
          <img src={user.avatarUrl} alt="" className="greeting__avatar" />
        )}
      </header>

      {/* Stats strip */}
      <div className="stats-strip">
        <div className="stats-strip__item">
          <span className="stats-strip__value">{dashboard?.eventHistory.length ?? 0}</span>
          <span className="stats-strip__label">Events</span>
        </div>
        <div className="stats-strip__divider" />
        <div className="stats-strip__item">
          <span className="stats-strip__value">
            {dashboard?.eventHistory.filter((e) => e.standing !== null).length ?? 0}
          </span>
          <span className="stats-strip__label">Ranked</span>
        </div>
        <div className="stats-strip__divider" />
        <div className="stats-strip__item">
          <span className="stats-strip__value">
            {dashboard?.eventHistory.reduce((best, e) =>
              e.standing !== null && (best === null || e.standing < best) ? e.standing : best,
            null as number | null) ?? '—'}
          </span>
          <span className="stats-strip__label">Best Rank</span>
        </div>
      </div>

      {/* Events list or empty state */}
      <section className="dashboard-section">
        <div className="section-header">
          <h2 className="section-title">My Events</h2>
          <Link to="/programs" className="section-action">Browse</Link>
        </div>

        {hasHistory ? (
          <div className="event-list">
            {dashboard!.eventHistory
              .filter(entry => entry.eventId)
              .map((entry) => (
              <EventCard key={entry.eventId._id} entry={entry} />
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <Icon icon="mdi:calendar-blank-outline" width={56} className="empty-state__icon" />
            <p className="empty-state__title">No events yet</p>
            <p className="empty-state__desc">You have not participated in any programs.</p>
            <Link to="/programs" className="btn btn--primary" id="browse-programs-cta">
              Browse Programs
            </Link>
          </div>
        )}
      </section>
    </div>
  );
}
