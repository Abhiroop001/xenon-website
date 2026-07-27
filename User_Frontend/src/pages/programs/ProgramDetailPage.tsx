import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ChevronLeft, CalendarDays, ChevronRight } from 'lucide-react';
import { Icon } from '@iconify/react';
import { programsApi } from '../../api/programs.api';
import { eventsApi } from '../../api/events.api';
import type { Program, Event } from '../../types';

const getImageUrl = (url?: string) => {
  if (!url) return '';
  if (url.includes('drive.google.com/file/d/')) {
    const fileId = url.split('/file/d/')[1]?.split('/')[0];
    return `https://drive.google.com/thumbnail?id=${fileId}&sz=w1200`;
  }
  return url;
};

const STATUS_LABELS: Record<string, string> = {
  upcoming: 'Upcoming', active: 'Open', grading: 'Grading', completed: 'Ended',
};
const STATUS_CLASS: Record<string, string> = {
  upcoming: 'badge--upcoming', active: 'badge--active',
  grading: 'badge--grading', completed: 'badge--completed',
};

export default function ProgramDetailPage() {
  const { programId } = useParams<{ programId: string }>();
  const [program, setProgram] = useState<Program | null>(null);
  const [events, setEvents]   = useState<Event[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!programId) return;
    Promise.all([
      programsApi.getById(programId),
      eventsApi.getByProgram(programId),
    ]).then(([pRes, eRes]) => {
      setProgram(pRes.data.data ?? null);
      setEvents(eRes.data.data ?? []);
    }).catch(console.error)
      .finally(() => setIsLoading(false));
  }, [programId]);

  if (isLoading) return <div className="page-loader"><div className="spinner" /></div>;
  if (!program)  return <div className="page"><p className="error-text">Program not found.</p></div>;

  return (
    <div className="page">
      <div className="page-topbar">
        <Link to="/programs" className="back-btn" aria-label="Back to programs">
          <ChevronLeft size={20} />
        </Link>
        <h1 className="page-topbar__title">{program.name}</h1>
      </div>

      {/* Hero image */}
      {program.imageUrl && (
        <div className="program-hero">
          <img src={getImageUrl(program.imageUrl)} alt={program.name} className="program-hero__img" />
        </div>
      )}

      <p className="program-desc">{program.description}</p>

      {/* Events list */}
      <section className="section">
        <h2 className="section-title">Events ({events.length})</h2>

        {events.length === 0 ? (
          <div className="empty-state">
            <Icon icon="mdi:calendar-blank-outline" width={48} className="empty-state__icon" />
            <p className="empty-state__title">No events yet</p>
          </div>
        ) : (
          <div className="event-list">
            {events.map((event) => (
              <Link
                key={event._id}
                to={`/events/${event._id}`}
                className="event-card"
                aria-label={`View ${event.name} event`}
              >
                <div className="event-card__header">
                  <span className={`badge ${STATUS_CLASS[event.status] ?? ''}`}>
                    {STATUS_LABELS[event.status] ?? event.status}
                  </span>
                  <span className="event-card__types">
                    {event.allowedFileTypes.join(' · ')}
                  </span>
                </div>
                <h3 className="event-card__name">{event.name}</h3>
                <p className="event-card__desc">{event.description}</p>
                <div className="event-card__footer">
                  <span className="event-card__date">
                    <CalendarDays size={12} />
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
