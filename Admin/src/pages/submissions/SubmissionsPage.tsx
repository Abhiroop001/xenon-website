import { useEffect, useState } from 'react';
import { eventsApi, submissionsApi } from '../../api/admin.api';
import type { Event } from '../../types';
import { Search, ExternalLink, Download, FileText, HardDrive, UserCheck, Calendar, Eye, X } from 'lucide-react';

export default function SubmissionsPage() {
  const [events, setEvents]               = useState<Event[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<string>('');
  const [submissions, setSubmissions]     = useState<any[]>([]);
  const [isLoading, setIsLoading]         = useState(true);
  const [isSubLoading, setIsSubLoading]   = useState(false);
  const [searchQuery, setSearchQuery]     = useState('');

  // Preview Modal
  const [previewSub, setPreviewSub]       = useState<any | null>(null);

  // Fetch all events on mount
  useEffect(() => {
    eventsApi.getAll()
      .then((res) => {
        const evts = res.data.data ?? [];
        setEvents(evts);
        if (evts.length > 0) {
          setSelectedEvent(evts[0]._id);
        }
      })
      .catch(console.error)
      .finally(() => setIsLoading(false));
  }, []);

  // Fetch submissions when selectedEvent changes
  useEffect(() => {
    if (!selectedEvent) return;
    setIsSubLoading(true);
    submissionsApi.getByEvent(selectedEvent)
      .then((res) => setSubmissions(res.data.data ?? []))
      .catch(console.error)
      .finally(() => setIsSubLoading(false));
  }, [selectedEvent]);

  if (isLoading) return <div className="page-loader"><div className="spinner" /></div>;

  const currentEvent = events.find((e) => e._id === selectedEvent);

  // Filter submissions by search term
  const filteredSubmissions = submissions.filter((sub) => {
    if (!searchQuery.trim()) return true;
    const term = searchQuery.toLowerCase();
    const userName = (sub.userId?.fullName || '').toLowerCase();
    const userEmail = (sub.userId?.email || '').toLowerCase();
    const fileName = (sub.originalFileName || '').toLowerCase();
    const fileType = (sub.fileType || '').toLowerCase();
    return userName.includes(term) || userEmail.includes(term) || fileName.includes(term) || fileType.includes(term);
  });

  // Calculate metrics
  const totalCount = submissions.length;
  const totalSizeMB = submissions.reduce((sum, s) => sum + (s.fileSizeMB || 0), 0);
  const totalSizeFormatted = totalSizeMB > 1024
    ? `${(totalSizeMB / 1024).toFixed(2)} GB`
    : `${totalSizeMB.toFixed(1)} MB`;
  const uniqueUsersCount = new Set(submissions.map((s) => s.userId?._id?.toString() || s.userId?.toString())).size;

  return (
    <div className="admin-page">
      <header className="admin-page__header" style={{ flexWrap: 'wrap', gap: 'var(--space-md)' }}>
        <div>
          <h1 className="admin-page__title">Google Drive Submissions</h1>
          <p className="admin-page__subtitle">View, preview, and download student project files stored on Google Drive</p>
        </div>
      </header>

      {/* Event Selector */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-md)', alignItems: 'center', justifyContent: 'space-between' }}>
        <div className="admin-field" style={{ maxWidth: 420, flex: 1 }}>
          <label htmlFor="sub-event-select" className="admin-field__label">Select Competition Event</label>
          <select
            id="sub-event-select"
            className="admin-field__select"
            value={selectedEvent}
            onChange={(e) => setSelectedEvent(e.target.value)}
          >
            {events.map((ev) => (
              <option key={ev._id} value={ev._id}>
                {ev.name} ({ev.department}) — [{ev.status.toUpperCase()}]
              </option>
            ))}
          </select>
        </div>

        {currentEvent && (
          <div style={{ display: 'flex', gap: 'var(--space-sm)', alignItems: 'center' }}>
            <span className={`badge badge--${currentEvent.status === 'active' ? 'active' : currentEvent.status === 'upcoming' ? 'upcoming' : 'primary'}`}>
              {currentEvent.status.toUpperCase()}
            </span>
            <span className="text-muted" style={{ fontSize: '0.8125rem' }}>
              <Calendar size={14} style={{ verticalAlign: 'middle', marginRight: 4 }} />
              Allowed: {currentEvent.allowedFileTypes.join(', ')} (Max {currentEvent.maxFileSizeMB} MB)
            </span>
          </div>
        )}
      </div>

      {/* Metric Summary Bar */}
      <div className="stat-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
        <div className="stat-card">
          <div className="stat-card__icon" style={{ background: 'rgba(124,58,237,0.15)', color: '#8b5cf6' }}>
            <FileText size={22} />
          </div>
          <div>
            <p className="stat-card__value">{totalCount}</p>
            <p className="stat-card__label">Uploaded Files</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-card__icon" style={{ background: 'rgba(16,185,129,0.15)', color: '#10b981' }}>
            <HardDrive size={22} />
          </div>
          <div>
            <p className="stat-card__value">{totalSizeFormatted}</p>
            <p className="stat-card__label">Drive Storage Used</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-card__icon" style={{ background: 'rgba(6,182,212,0.15)', color: '#06b6d4' }}>
            <UserCheck size={22} />
          </div>
          <div>
            <p className="stat-card__value">{uniqueUsersCount}</p>
            <p className="stat-card__label">Unique Participants</p>
          </div>
        </div>
      </div>

      {/* Submissions Roster Section */}
      <section className="admin-section">
        <div className="admin-section__header" style={{ flexWrap: 'wrap', gap: 'var(--space-md)' }}>
          <div>
            <h2 className="admin-section__title">Event Google Drive Submissions ({filteredSubmissions.length})</h2>
            <p className="text-muted" style={{ fontSize: '0.8125rem' }}>Project files submitted by participants</p>
          </div>

          {/* Search Bar */}
          <div style={{ position: 'relative', width: 280 }}>
            <Search size={15} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--clr-text-muted)' }} />
            <input
              type="text"
              className="admin-field__input"
              style={{ paddingLeft: 34, fontSize: '0.8125rem' }}
              placeholder="Search Participant, File Name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        {isSubLoading ? (
          <div className="page-loader" style={{ minHeight: 160 }}><div className="spinner" /></div>
        ) : filteredSubmissions.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3rem 1rem', background: 'var(--clr-surface)', borderRadius: 'var(--radius-md)', border: '1px dashed var(--clr-border)' }}>
            <p className="text-muted">
              {searchQuery ? 'No submissions match your search query.' : 'No project files have been submitted for this event yet.'}
            </p>
          </div>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Participant</th>
                  <th>Submitted File</th>
                  <th>Type &amp; Size</th>
                  <th>Submitted Date</th>
                  <th>Google Drive Links</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredSubmissions.map((sub) => {
                  const userName = sub.userId?.fullName || 'Unknown User';
                  const userEmail = sub.userId?.email || 'N/A';
                  const fileName = sub.originalFileName || 'Submitted File';
                  const fileType = sub.fileType || 'FILE';
                  const fileSize = sub.fileSizeMB ? `${sub.fileSizeMB.toFixed(1)} MB` : 'N/A';
                  const dateStr = sub.submittedAt ? new Date(sub.submittedAt).toLocaleString() : 'N/A';

                  return (
                    <tr key={sub._id}>
                      {/* Participant Info */}
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                          <div
                            style={{
                              width: 32,
                              height: 32,
                              borderRadius: '50%',
                              background: 'var(--clr-primary-dim)',
                              color: 'var(--clr-primary-lt)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontWeight: 700,
                              fontSize: '0.8125rem',
                            }}
                          >
                            {userName.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <strong>{userName}</strong>
                            <div className="text-muted" style={{ fontSize: '0.75rem' }}>{userEmail}</div>
                          </div>
                        </div>
                      </td>

                      {/* File Info */}
                      <td>
                        <div style={{ fontWeight: 600, color: 'var(--clr-text-primary)', maxWidth: 220 }} className="text-clamp">
                          {fileName}
                        </div>
                      </td>

                      {/* Type & Size */}
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                          <span className="badge badge--primary">{fileType}</span>
                          <span className="text-muted" style={{ fontSize: '0.75rem' }}>{fileSize}</span>
                        </div>
                      </td>

                      {/* Date */}
                      <td className="text-muted" style={{ fontSize: '0.8125rem' }}>{dateStr}</td>

                      {/* Drive Links */}
                      <td>
                        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                          {sub.driveWebViewLink && (
                            <a
                              href={sub.driveWebViewLink}
                              target="_blank"
                              rel="noreferrer"
                              className="btn btn--ghost btn--sm"
                              style={{ height: 28, fontSize: '0.75rem', padding: '0 8px' }}
                            >
                              <ExternalLink size={13} /> View on Drive
                            </a>
                          )}
                          {sub.driveDownloadLink && (
                            <a
                              href={sub.driveDownloadLink}
                              target="_blank"
                              rel="noreferrer"
                              className="table-btn"
                              title="Download File"
                            >
                              <Download size={14} />
                            </a>
                          )}
                        </div>
                      </td>

                      {/* Actions */}
                      <td>
                        <div className="table-actions" style={{ justifyContent: 'flex-end' }}>
                          <button
                            className="table-btn"
                            title="Preview File"
                            onClick={() => setPreviewSub(sub)}
                          >
                            <Eye size={16} /> Details
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Preview / Detail Modal */}
      {previewSub && (
        <div className="modal-overlay" onClick={() => setPreviewSub(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 640 }}>
            <header className="modal__header">
              <div className="modal__title-group">
                <div>
                  <h3 className="modal__title">Submission File Details</h3>
                  <p className="modal__subtitle">Submitted by {previewSub.userId?.fullName}</p>
                </div>
              </div>
              <button className="modal__close" onClick={() => setPreviewSub(null)}>
                <X size={20} />
              </button>
            </header>

            <div className="modal__body" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ background: 'var(--clr-surface-2)', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--clr-border)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
                  <div>
                    <h4 style={{ fontSize: '1.05rem', fontWeight: 700 }}>{previewSub.originalFileName}</h4>
                    <p className="text-muted" style={{ fontSize: '0.8125rem' }}>{previewSub.userId?.email}</p>
                  </div>
                  <span className="badge badge--primary">{previewSub.fileType}</span>
                </div>

                <div style={{ display: 'flex', gap: '1.5rem', fontSize: '0.8125rem', color: 'var(--clr-text-secondary)' }}>
                  <div>File Size: <strong>{previewSub.fileSizeMB ? `${previewSub.fileSizeMB.toFixed(1)} MB` : 'N/A'}</strong></div>
                  <div>Submitted: <strong>{previewSub.submittedAt ? new Date(previewSub.submittedAt).toLocaleString() : 'N/A'}</strong></div>
                </div>
              </div>

              {/* Action Buttons */}
              <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
                {previewSub.driveWebViewLink && (
                  <a
                    href={previewSub.driveWebViewLink}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn--primary"
                  >
                    <ExternalLink size={16} /> Open in Google Drive
                  </a>
                )}
                {previewSub.driveDownloadLink && (
                  <a
                    href={previewSub.driveDownloadLink}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn--ghost"
                  >
                    <Download size={16} /> Download File
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
