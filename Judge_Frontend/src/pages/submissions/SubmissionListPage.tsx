import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, CheckCircle, Clock } from 'lucide-react';
import { Icon } from '@iconify/react';
import { judgeApi } from '../../api/judge.api';
import type { Submission } from '../../types';

const FILE_ICONS: Record<string, string> = {
  JPEG: 'mdi:image', PDF: 'mdi:file-pdf-box',
  MP3: 'mdi:music-note', MP4: 'mdi:video',
};

export default function SubmissionListPage() {
  const { eventId } = useParams<{ eventId: string }>();
  const navigate    = useNavigate();

  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [isLoading, setIsLoading]     = useState(true);

  useEffect(() => {
    if (!eventId) return;
    judgeApi.getSubmissions(eventId)
      .then((res) => {
        // Backend already attaches isGradedByMe for each submission
        setSubmissions(res.data.data ?? []);
      })
      .catch(console.error)
      .finally(() => setIsLoading(false));
  }, [eventId]);

  if (isLoading) return <div className="page-loader"><div className="spinner" /></div>;

  const pending = submissions.filter((s) => !s.isGradedByMe);
  const graded  = submissions.filter((s) => s.isGradedByMe);

  return (
    <div className="page">
      <div className="page-topbar">
        <button className="back-btn" onClick={() => navigate(-1)} aria-label="Back">
          <ChevronLeft size={20} />
        </button>
        <h1 className="page-topbar__title">Submissions</h1>
      </div>

      {/* Progress */}
      <div className="grading-progress">
        <div className="grading-progress__bar-wrap">
          <div
            className="grading-progress__bar"
            style={{ width: `${submissions.length ? (graded.length / submissions.length) * 100 : 0}%` }}
          />
        </div>
        <p className="grading-progress__text">
          {graded.length} / {submissions.length} graded
        </p>
      </div>

      {/* Pending */}
      {pending.length > 0 && (
        <section className="judge-section">
          <h2 className="section-title section-title--amber">
            <Clock size={14} />
            Pending ({pending.length})
          </h2>
          <div className="submission-list">
            {pending.map((sub) => (
              <Link
                key={sub._id}
                to={`/submissions/${sub._id}/grade`}
                className="submission-item submission-item--pending"
                aria-label={`Grade ${sub.userName}'s submission`}
              >
                <Icon icon={FILE_ICONS[sub.fileType] ?? 'mdi:file'} width={28} className="submission-item__icon" />
                <div className="submission-item__body">
                  <p className="submission-item__name">{sub.userName}</p>
                  {sub.originalFileName && (
                    <p className="submission-item__file">{sub.originalFileName}</p>
                  )}
                </div>
                <ChevronRight size={18} className="submission-item__arrow" />
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Graded */}
      {graded.length > 0 && (
        <section className="judge-section">
          <h2 className="section-title">
            <CheckCircle size={14} />
            Graded ({graded.length})
          </h2>
          <div className="submission-list">
            {graded.map((sub) => (
              <Link
                key={sub._id}
                to={`/submissions/${sub._id}/grade`}
                className="submission-item submission-item--graded"
                aria-label={`Update grade for ${sub.userName}`}
              >
                <Icon icon={FILE_ICONS[sub.fileType] ?? 'mdi:file'} width={28} className="submission-item__icon submission-item__icon--graded" />
                <div className="submission-item__body">
                  <p className="submission-item__name">{sub.userName}</p>
                  {sub.originalFileName && (
                    <p className="submission-item__file">{sub.originalFileName}</p>
                  )}
                </div>
                <CheckCircle size={18} className="submission-item__check" />
              </Link>
            ))}
          </div>
        </section>
      )}

      {submissions.length === 0 && (
        <div className="empty-state">
          <Icon icon="mdi:inbox-outline" width={56} className="empty-state__icon" />
          <p className="empty-state__title">No submissions yet</p>
        </div>
      )}
    </div>
  );
}
