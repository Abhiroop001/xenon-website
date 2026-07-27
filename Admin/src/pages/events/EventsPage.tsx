import { useEffect, useState } from 'react';
import { eventsApi, programsApi, adminApi } from '../../api/admin.api';
import type { Event, Program, EventStatus, AllowedFileType } from '../../types';
import { Plus, Trash2, Check, X, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';

const STATUS_OPTIONS: EventStatus[] = ['upcoming', 'active', 'grading', 'completed'];
const FILE_TYPE_OPTIONS: AllowedFileType[] = ['JPEG', 'PDF', 'MP3', 'MP4'];

export default function EventsPage() {
  const [events, setEvents]     = useState<Event[]>([]);
  const [programs, setPrograms] = useState<Program[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving]     = useState(false);
  const [clearingCache, setClearingCache] = useState(false);
  const [error, setError]       = useState('');

  const [form, setForm] = useState({
    programId: '', name: '', description: '', guidelines: '',
    department: '', allowedFileTypes: [] as AllowedFileType[],
    maxFileSizeMB: '100', startDate: '', endDate: '',
  });

  function load() {
    setIsLoading(true);
    Promise.all([eventsApi.getAll(), programsApi.getAll()])
      .then(([eRes, pRes]) => { setEvents(eRes.data.data ?? []); setPrograms(pRes.data.data ?? []); })
      .catch(console.error).finally(() => setIsLoading(false));
  }
  useEffect(() => { load(); }, []);

  async function handleClearCache() {
    setClearingCache(true);
    try {
      const res = await adminApi.clearCache();
      toast.success(res.data.message || 'Redis cache cleared successfully!');
      load();
    } catch {
      toast.error('Failed to clear cache.');
    } finally {
      setClearingCache(false);
    }
  }

  function toggleFileType(ft: AllowedFileType) {
    setForm((f) => ({
      ...f,
      allowedFileTypes: f.allowedFileTypes.includes(ft)
        ? f.allowedFileTypes.filter((t) => t !== ft)
        : [...f.allowedFileTypes, ft],
    }));
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault(); setError(''); setSaving(true);
    try {
      await eventsApi.create({ ...form, maxFileSizeMB: Number(form.maxFileSizeMB) });
      setShowForm(false); setForm({ programId: '', name: '', description: '', guidelines: '', department: '', allowedFileTypes: [], maxFileSizeMB: '100', startDate: '', endDate: '' });
      load();
    } catch (err: unknown) {
      setError((err as { response?: { data?: { error?: string } } }).response?.data?.error ?? 'Failed.');
    } finally { setSaving(false); }
  }

  async function handleStatusChange(id: string, status: EventStatus) {
    await eventsApi.setStatus(id, status).catch(console.error); load();
  }

  async function handleDelete(id: string) {
    if (!confirm('Delete this event? This will remove all registrations and submissions.')) return;
    await eventsApi.remove(id).catch(console.error); load();
  }

  return (
    <div className="admin-page">
      <header className="admin-page__header">
        <div><h1 className="admin-page__title">Events</h1><p className="admin-page__subtitle">{events.length} event(s)</p></div>
        <div style={{ display: 'flex', gap: 'var(--space-sm)' }}>
          <button
            id="clear-event-cache-btn"
            className="btn btn--ghost"
            onClick={handleClearCache}
            disabled={clearingCache}
            title="Purge Redis cache after event deletions or updates"
          >
            <RefreshCw size={15} style={{ animation: clearingCache ? 'spin 0.8s linear infinite' : 'none' }} /> Clear Cache
          </button>
          <button id="add-event-btn" className="btn btn--primary" onClick={() => setShowForm((v) => !v)}><Plus size={16} /> Add Event</button>
        </div>
      </header>

      {showForm && (
        <form className="admin-form" onSubmit={handleCreate}>
          <h2 className="admin-form__title">New Event</h2>
          {error && <div className="alert alert--error">{error}</div>}
          <div className="admin-form__grid">
            <div className="admin-field"><label htmlFor="ev-program" className="admin-field__label">Program</label>
              <select id="ev-program" className="admin-field__select" value={form.programId} onChange={(e) => setForm((f) => ({ ...f, programId: e.target.value }))} required>
                <option value="">Select program</option>
                {programs.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
              </select>
            </div>
            <div className="admin-field"><label htmlFor="ev-name" className="admin-field__label">Event Name</label><input id="ev-name" type="text" className="admin-field__input" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} required /></div>
            <div className="admin-field"><label htmlFor="ev-dept" className="admin-field__label">Department</label><input id="ev-dept" type="text" className="admin-field__input" value={form.department} onChange={(e) => setForm((f) => ({ ...f, department: e.target.value }))} required /></div>
            <div className="admin-field"><label htmlFor="ev-size" className="admin-field__label">Max File Size (MB)</label><input id="ev-size" type="number" className="admin-field__input" value={form.maxFileSizeMB} onChange={(e) => setForm((f) => ({ ...f, maxFileSizeMB: e.target.value }))} min={1} required /></div>
            <div className="admin-field"><label htmlFor="ev-start" className="admin-field__label">Start Date</label><input id="ev-start" type="datetime-local" className="admin-field__input" value={form.startDate} onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value }))} required /></div>
            <div className="admin-field"><label htmlFor="ev-end" className="admin-field__label">End Date</label><input id="ev-end" type="datetime-local" className="admin-field__input" value={form.endDate} onChange={(e) => setForm((f) => ({ ...f, endDate: e.target.value }))} required /></div>
          </div>
          <div className="admin-field"><label className="admin-field__label">Allowed File Types</label>
            <div className="checkbox-group">
              {FILE_TYPE_OPTIONS.map((ft) => (
                <label key={ft} className="checkbox-item">
                  <input type="checkbox" checked={form.allowedFileTypes.includes(ft)} onChange={() => toggleFileType(ft)} />
                  {ft}
                </label>
              ))}
            </div>
          </div>
          <div className="admin-field"><label htmlFor="ev-desc" className="admin-field__label">Description</label><textarea id="ev-desc" className="admin-field__textarea" value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} rows={2} required /></div>
          <div className="admin-field"><label htmlFor="ev-guidelines" className="admin-field__label">Guidelines</label><textarea id="ev-guidelines" className="admin-field__textarea" value={form.guidelines} onChange={(e) => setForm((f) => ({ ...f, guidelines: e.target.value }))} rows={4} required /></div>
          <div className="admin-form__actions">
            <button type="button" className="btn btn--ghost" onClick={() => setShowForm(false)}><X size={16} /> Cancel</button>
            <button id="save-event-btn" type="submit" className="btn btn--primary" disabled={saving}>{saving ? <span className="btn__spinner" /> : <><Check size={16} /> Create</>}</button>
          </div>
        </form>
      )}

      {isLoading ? <div className="page-loader"><div className="spinner" /></div> : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>Name</th><th>Program</th><th>Department</th><th>Status</th><th>Registrations</th><th>Actions</th></tr></thead>
            <tbody>
              {events.map((ev) => (
                <tr key={ev._id}>
                  <td><strong>{ev.name}</strong></td>
                  <td className="text-muted">
                    {ev.programId && typeof ev.programId === 'object' 
                      ? (ev.programId as Program).name 
                      : (ev.programId || 'Unknown Program')}
                  </td>
                  <td>{ev.department}</td>
                  <td>
                    <select
                      id={`event-status-${ev._id}`}
                      className="status-select"
                      value={ev.status}
                      onChange={(e) => handleStatusChange(ev._id, e.target.value as EventStatus)}
                    >
                      {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </td>
                  <td>{ev.registrationCount ?? 0}</td>
                  <td>
                    <div className="table-actions">
                      <button className="table-btn table-btn--danger" onClick={() => handleDelete(ev._id)} aria-label={`Delete ${ev.name}`} title="Delete"><Trash2 size={14} /></button>
                    </div>
                  </td>
                </tr>
              ))}
              {events.length === 0 && <tr><td colSpan={6} className="table-empty">No events yet.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
