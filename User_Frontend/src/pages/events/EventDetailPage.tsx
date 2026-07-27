import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ChevronLeft, CalendarDays, Upload, FileText, Clock } from 'lucide-react';
import { Icon } from '@iconify/react';
import { eventsApi } from '../../api/events.api';
import { registrationsApi } from '../../api/registrations.api';
import { submissionsApi } from '../../api/submissions.api';
import type { Event, Submission } from '../../types';

export default function EventDetailPage() {
  const { eventId } = useParams<{ eventId: string }>();
  const navigate    = useNavigate();

  const [event, setEvent]               = useState<Event | null>(null);
  const [isRegistered, setIsRegistered] = useState(false);
  const [submission, setSubmission]     = useState<Submission | null>(null);
  const [isLoading, setIsLoading]       = useState(true);

  const formatDate = (dateStr: string | Date) => {
    return new Date(dateStr).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  };

  useEffect(() => {
    if (!eventId) return;
    Promise.all([
      eventsApi.getById(eventId),
      registrationsApi.checkRegistration(eventId),
      submissionsApi.getMySubmission(eventId),
    ]).then(([eRes, rRes, sRes]) => {
      setEvent(eRes.data.data ?? null);
      setIsRegistered(rRes.data.data?.isRegistered ?? false);
      setSubmission(sRes.data.data ?? null);
    }).catch(console.error)
      .finally(() => setIsLoading(false));
  }, [eventId]);

  if (isLoading) return <div className="page-loader"><div className="spinner" /></div>;
  if (!event)   return <div className="page"><p className="error-text">Event not found.</p></div>;

  const isOpen = event.status === 'active';
  const isPastStartDate = new Date(event.startDate) <= new Date();

  return (
    <div className="page">
      <div className="page-topbar">
        <button className="back-btn" onClick={() => navigate(-1)} aria-label="Back">
          <ChevronLeft size={20} />
        </button>
        <h1 className="page-topbar__title">{event.name}</h1>
      </div>

      {/* Status banner */}
      <div className={`event-status-banner event-status-banner--${event.status}`}>
        <Clock size={14} />
        {event.status === 'upcoming'
          ? (isPastStartDate ? 'Submissions opening soon' : `Submissions open on ${formatDate(event.startDate)}`)
          : event.status === 'active'
          ? `Submissions close on ${formatDate(event.endDate)}`
          : event.status === 'grading'
          ? 'Grading in progress'
          : 'Event has ended'
        }
      </div>

      {/* Guidelines */}
      <section className="event-section">
        <h2 className="event-section__title">
          <FileText size={16} /> Guidelines
        </h2>
        <p className="event-guidelines">{event.guidelines}</p>
      </section>

      {/* Tutorial Videos */}
      {event.tutorialVideos.length > 0 && (
        <section className="event-section">
          <h2 className="event-section__title">
            <Icon icon="mdi:play-circle-outline" width={16} /> Tutorial Videos
          </h2>
          {event.tutorialVideos.map((video) => (
            <a
              key={video.driveFileId}
              href={`https://drive.google.com/file/d/${video.driveFileId}/view`}
              target="_blank"
              rel="noopener noreferrer"
              className="tutorial-link"
            >
              <Icon icon="mdi:play-circle" width={20} className="tutorial-link__icon" />
              {video.title}
            </a>
          ))}
        </section>
      )}

      {/* Submission info */}
      <div className="event-meta">
        <div className="event-meta__item">
          <CalendarDays size={14} />
          <span>{formatDate(event.startDate)} &mdash; {formatDate(event.endDate)}</span>
        </div>
        <div className="event-meta__item">
          <Icon icon="mdi:file-multiple-outline" width={14} />
          <span>{event.allowedFileTypes.join(', ')}</span>
        </div>
      </div>

      {/* Current submission */}
      {submission && (
        <div className="submission-preview">
          <Icon icon="mdi:check-circle" width={18} className="submission-preview__icon" />
          <div>
            <p className="submission-preview__title">Submission uploaded</p>
            <p className="submission-preview__file">{submission.originalFileName}</p>
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="event-actions">
        {!isRegistered ? (
          <Link
            to={`/events/${eventId}/register`}
            id="event-register-btn"
            className="btn btn--primary btn--full btn--large"
          >
            Register for This Event
          </Link>
        ) : isOpen ? (
          <Link
            to={`/events/${eventId}/submit`}
            id="event-submit-btn"
            className="btn btn--accent btn--full btn--large"
          >
            <Upload size={18} />
            {submission ? 'Update Submission' : 'Upload Submission'}
          </Link>
        ) : event.status === 'upcoming' ? (
          <div className="btn btn--disabled btn--full btn--large" aria-disabled="true">
            {isPastStartDate ? 'Submissions Delayed' : 'Submissions Not Open Yet'}
          </div>
        ) : (
          <div className="btn btn--disabled btn--full btn--large" aria-disabled="true">
            Submissions Closed
          </div>
        )}
      </div>
    </div>
  );
}
