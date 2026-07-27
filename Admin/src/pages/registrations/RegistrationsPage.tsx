import { useEffect, useState } from 'react';
import { eventsApi, registrationsApi } from '../../api/admin.api';
import type { Event } from '../../types';
import { Search, Download, CheckCircle2, UserCheck, Calendar, Eye, X, Phone, Mail, MapPin, Hash } from 'lucide-react';
import toast from 'react-hot-toast';

export default function RegistrationsPage() {
  const [events, setEvents]               = useState<Event[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<string>('');
  const [registrations, setRegistrations] = useState<any[]>([]);
  const [isLoading, setIsLoading]         = useState(true);
  const [isRegLoading, setIsRegLoading]   = useState(false);
  const [searchQuery, setSearchQuery]     = useState('');

  // Participant Detail Modal state
  const [inspectReg, setInspectReg]       = useState<any | null>(null);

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

  // Fetch event registrations whenever selectedEvent changes
  useEffect(() => {
    if (!selectedEvent) return;
    setIsRegLoading(true);
    registrationsApi.getByEvent(selectedEvent)
      .then((res) => setRegistrations(res.data.data ?? []))
      .catch(console.error)
      .finally(() => setIsRegLoading(false));
  }, [selectedEvent]);

  // Export registrations data to CSV
  function handleExportCSV() {
    if (registrations.length === 0) {
      toast.error('No registrations to export');
      return;
    }
    const currentEvent = events.find((e) => e._id === selectedEvent);
    const eventName = currentEvent?.name.replace(/[^a-zA-Z0-9]/g, '_') || 'Event';
    
    const headers = ['Full Name', 'Email', 'Phone', 'Age', 'Address', 'Terms Accepted', 'Registered Date'];
    const rows = registrations.map((r) => [
      `"${r.formData?.fullName || r.userId?.fullName || ''}"`,
      `"${r.formData?.email || r.userId?.email || ''}"`,
      `"${r.formData?.phone || ''}"`,
      `"${r.formData?.age || ''}"`,
      `"${(r.formData?.address || '').replace(/"/g, '""')}"`,
      `"${r.hasAcceptedTerms ? 'Yes' : 'No'}"`,
      `"${r.createdAt ? new Date(r.createdAt).toLocaleString() : ''}"`,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `${eventName}_Registrations.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('CSV Export downloaded');
  }

  if (isLoading) return <div className="page-loader"><div className="spinner" /></div>;

  const currentEvent = events.find((e) => e._id === selectedEvent);

  // Filter registrations by search term
  const filteredRegistrations = registrations.filter((r) => {
    if (!searchQuery.trim()) return true;
    const term = searchQuery.toLowerCase();
    const name = (r.formData?.fullName || r.userId?.fullName || '').toLowerCase();
    const email = (r.formData?.email || r.userId?.email || '').toLowerCase();
    const phone = (r.formData?.phone || '').toLowerCase();
    const address = (r.formData?.address || '').toLowerCase();
    return name.includes(term) || email.includes(term) || phone.includes(term) || address.includes(term);
  });

  // Calculate quick stats
  const totalCount = registrations.length;
  const termsAcceptedCount = registrations.filter((r) => r.hasAcceptedTerms).length;
  const avgAge = registrations.length > 0
    ? (registrations.reduce((s, r) => s + (Number(r.formData?.age) || 0), 0) / registrations.length).toFixed(1)
    : 'N/A';

  return (
    <div className="admin-page">
      <header className="admin-page__header" style={{ flexWrap: 'wrap', gap: 'var(--space-md)' }}>
        <div>
          <h1 className="admin-page__title">Event Registrations Data</h1>
          <p className="admin-page__subtitle">View and export participant registration details per competition event</p>
        </div>

        <button className="btn btn--primary" onClick={handleExportCSV} disabled={registrations.length === 0}>
          <Download size={16} /> Export CSV
        </button>
      </header>

      {/* Event Selector & Info */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-md)', alignItems: 'center', justifyContent: 'space-between' }}>
        <div className="admin-field" style={{ maxWidth: 420, flex: 1 }}>
          <label htmlFor="reg-event-select" className="admin-field__label">Select Competition Event</label>
          <select
            id="reg-event-select"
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
              {new Date(currentEvent.startDate).toLocaleDateString()} &ndash; {new Date(currentEvent.endDate).toLocaleDateString()}
            </span>
          </div>
        )}
      </div>

      {/* Metric Summary Cards */}
      <div className="stat-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
        <div className="stat-card">
          <div className="stat-card__icon" style={{ background: 'rgba(124,58,237,0.15)', color: '#8b5cf6' }}>
            <UserCheck size={22} />
          </div>
          <div>
            <p className="stat-card__value">{totalCount}</p>
            <p className="stat-card__label">Total Registered Users</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-card__icon" style={{ background: 'rgba(16,185,129,0.15)', color: '#10b981' }}>
            <CheckCircle2 size={22} />
          </div>
          <div>
            <p className="stat-card__value">{termsAcceptedCount}</p>
            <p className="stat-card__label">Accepted Terms</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-card__icon" style={{ background: 'rgba(245,158,11,0.15)', color: '#f59e0b' }}>
            <Hash size={22} />
          </div>
          <div>
            <p className="stat-card__value">{avgAge}</p>
            <p className="stat-card__label">Average Participant Age</p>
          </div>
        </div>
      </div>

      {/* Registrations Data Table */}
      <section className="admin-section">
        <div className="admin-section__header" style={{ flexWrap: 'wrap', gap: 'var(--space-md)' }}>
          <div>
            <h2 className="admin-section__title">Participant Registration Roster ({filteredRegistrations.length})</h2>
            <p className="text-muted" style={{ fontSize: '0.8125rem' }}>Detailed participant data submitted during event registration</p>
          </div>

          {/* Search Filter */}
          <div style={{ position: 'relative', width: 280 }}>
            <Search size={15} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--clr-text-muted)' }} />
            <input
              type="text"
              className="admin-field__input"
              style={{ paddingLeft: 34, fontSize: '0.8125rem' }}
              placeholder="Search Name, Email, Phone..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        {isRegLoading ? (
          <div className="page-loader" style={{ minHeight: 160 }}><div className="spinner" /></div>
        ) : filteredRegistrations.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3rem 1rem', background: 'var(--clr-surface)', borderRadius: 'var(--radius-md)', border: '1px dashed var(--clr-border)' }}>
            <p className="text-muted">
              {searchQuery ? 'No registration records match your search query.' : 'No users have registered for this event yet.'}
            </p>
          </div>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Participant Name</th>
                  <th>Email Address</th>
                  <th>Phone Number</th>
                  <th>Age</th>
                  <th>Terms Accepted</th>
                  <th>Registration Date</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredRegistrations.map((reg) => {
                  const name = reg.formData?.fullName || reg.userId?.fullName || 'Anonymous User';
                  const email = reg.formData?.email || reg.userId?.email || 'N/A';
                  const phone = reg.formData?.phone || 'N/A';
                  const age = reg.formData?.age || 'N/A';
                  const regDate = reg.createdAt ? new Date(reg.createdAt).toLocaleString() : 'N/A';

                  return (
                    <tr key={reg._id}>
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
                            {name.charAt(0).toUpperCase()}
                          </div>
                          <strong>{name}</strong>
                        </div>
                      </td>
                      <td className="text-muted">{email}</td>
                      <td><code>{phone}</code></td>
                      <td className="text-muted">{age}</td>
                      <td>
                        <span className={`badge ${reg.hasAcceptedTerms ? 'badge--active' : 'badge--inactive'}`}>
                          {reg.hasAcceptedTerms ? 'Accepted' : 'Pending'}
                        </span>
                      </td>
                      <td className="text-muted" style={{ fontSize: '0.8125rem' }}>{regDate}</td>
                      <td>
                        <div className="table-actions" style={{ justifyContent: 'flex-end' }}>
                          <button
                            className="table-btn"
                            title="Inspect Participant Record"
                            onClick={() => setInspectReg(reg)}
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

      {/* Participant Detail Modal */}
      {inspectReg && (
        <div className="modal-overlay" onClick={() => setInspectReg(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 520 }}>
            <header className="modal__header">
              <div className="modal__title-group">
                <div>
                  <h3 className="modal__title">Registration Record Details</h3>
                  <p className="modal__subtitle">{currentEvent?.name}</p>
                </div>
              </div>
              <button className="modal__close" onClick={() => setInspectReg(null)}>
                <X size={20} />
              </button>
            </header>

            <div className="modal__body" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ background: 'var(--clr-surface-2)', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--clr-border)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
                  <div
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: '50%',
                      background: 'var(--clr-primary-dim)',
                      color: 'var(--clr-primary-lt)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: 800,
                      fontSize: '1.2rem',
                    }}
                  >
                    {(inspectReg.formData?.fullName || inspectReg.userId?.fullName || 'U').charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h4 style={{ fontSize: '1.05rem', fontWeight: 700 }}>{inspectReg.formData?.fullName || inspectReg.userId?.fullName}</h4>
                    <span className="badge badge--active">Registered Participant</span>
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', fontSize: '0.875rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--clr-text-secondary)' }}>
                    <Mail size={15} style={{ color: 'var(--clr-primary-lt)' }} />
                    <span>{inspectReg.formData?.email || inspectReg.userId?.email}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--clr-text-secondary)' }}>
                    <Phone size={15} style={{ color: 'var(--clr-success)' }} />
                    <span>{inspectReg.formData?.phone || 'Not provided'}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--clr-text-secondary)' }}>
                    <MapPin size={15} style={{ color: 'var(--clr-warning)' }} />
                    <span>{inspectReg.formData?.address || 'Not provided'}</span>
                  </div>
                </div>
              </div>

              <div style={{ background: 'var(--clr-surface-2)', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--clr-border)', fontSize: '0.8125rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span className="text-muted">Participant Age</span>
                  <strong>{inspectReg.formData?.age || 'N/A'} years old</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span className="text-muted">Terms &amp; Guidelines Accepted</span>
                  <span style={{ color: inspectReg.hasAcceptedTerms ? 'var(--clr-success)' : 'var(--clr-danger)' }}>
                    {inspectReg.hasAcceptedTerms ? '✔ Accepted' : '❌ Pending'}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span className="text-muted">Registration Timestamp</span>
                  <span>{inspectReg.createdAt ? new Date(inspectReg.createdAt).toLocaleString() : 'N/A'}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
