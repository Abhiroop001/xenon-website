import { useEffect, useState, useCallback } from 'react';
import { judgesApi, eventsApi } from '../../api/admin.api';
import type { Judge, Event } from '../../types';
import { Plus, UserX, Trash2, Check, X, CalendarDays, Link2Off } from 'lucide-react';
import toast from 'react-hot-toast';

// ─── Forms ────────────────────────────────────────────────────────────────────

interface JudgeForm {
  fullName: string; email: string; phone: string;
  department: string; plainPassword: string;
}

const EMPTY_FORM: JudgeForm = {
  fullName: '', email: '', phone: '', department: '', plainPassword: '',
};

// ─── Assign Events Modal ──────────────────────────────────────────────────────

interface AssignModalProps {
  judge: Judge;
  allEvents: Event[];
  onClose: () => void;
  onSaved: () => void;
}

function AssignEventsModal({ judge, allEvents, onClose, onSaved }: AssignModalProps) {
  const existingIds = new Set(
    (judge.assignedEvents as (string | Event)[]).map((e) =>
      typeof e === 'string' ? e : e._id
    )
  );

  const [selected, setSelected] = useState<Set<string>>(new Set(existingIds));
  const [saving, setSaving] = useState(false);

  function toggle(eventId: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(eventId) ? next.delete(eventId) : next.add(eventId);
      return next;
    });
  }

  async function handleSave() {
    setSaving(true);
    try {
      await judgesApi.assignEvents(judge._id, [...selected]);
      toast.success(`Events updated for ${judge.fullName}`);
      onSaved();
      onClose();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { error?: string } } }).response?.data?.error ??
        'Failed to update assignments.';
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  }

  const grouped: Record<string, Event[]> = {};
  allEvents.forEach((ev) => {
    if (!grouped[ev.status]) grouped[ev.status] = [];
    grouped[ev.status].push(ev);
  });

  const STATUS_ORDER = ['upcoming', 'active', 'grading', 'completed'] as const;
  const STATUS_LABEL: Record<string, string> = {
    upcoming: 'Upcoming', active: 'Active', grading: 'Grading', completed: 'Completed',
  };
  const STATUS_BADGE: Record<string, string> = {
    upcoming: 'badge--upcoming', active: 'badge--active',
    grading: 'badge--primary', completed: 'badge--inactive',
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="assign-modal-title"
      >
        <div className="modal__header">
          <div className="modal__title-group">
            <CalendarDays size={18} className="modal__title-icon" />
            <div>
              <h2 id="assign-modal-title" className="modal__title">Assign Events</h2>
              <p className="modal__subtitle">
                <code className="mono">{judge.judgeId}</code> &mdash; {judge.fullName}
              </p>
            </div>
          </div>
          <button className="modal__close" onClick={onClose} aria-label="Close modal">
            <X size={18} />
          </button>
        </div>

        <div className="modal__body">
          {allEvents.length === 0 ? (
            <p className="modal__empty">No events found. Create events first.</p>
          ) : (
            STATUS_ORDER.map((status) => {
              const events = grouped[status];
              if (!events || events.length === 0) return null;
              return (
                <div key={status} className="modal__group">
                  <p className="modal__group-label">
                    <span className={`badge ${STATUS_BADGE[status]}`}>
                      {STATUS_LABEL[status]}
                    </span>
                  </p>
                  <div className="modal__event-list">
                    {events.map((ev) => {
                      const isChecked = selected.has(ev._id);
                      return (
                        <label
                          key={ev._id}
                          className={`event-check${isChecked ? ' event-check--selected' : ''}`}
                          htmlFor={`ev-${ev._id}`}
                        >
                          <input
                            id={`ev-${ev._id}`}
                            type="checkbox"
                            className="event-check__input"
                            checked={isChecked}
                            onChange={() => toggle(ev._id)}
                          />
                          <span className="event-check__info">
                            <span className="event-check__name">{ev.name}</span>
                            <span className="event-check__dept">{ev.department}</span>
                          </span>
                          {isChecked && <Check size={14} className="event-check__tick" />}
                        </label>
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="modal__footer">
          <span className="modal__count">
            {selected.size} event{selected.size !== 1 ? 's' : ''} selected
          </span>
          <div className="modal__footer-actions">
            <button className="btn btn--ghost btn--sm" onClick={onClose}>
              <X size={14} /> Cancel
            </button>
            <button
              id="assign-events-save"
              className="btn btn--primary btn--sm"
              onClick={handleSave}
              disabled={saving}
            >
              {saving ? <span className="btn__spinner" /> : <><Check size={14} /> Save</>}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function JudgesPage() {
  const [judges, setJudges]             = useState<Judge[]>([]);
  const [allEvents, setAllEvents]       = useState<Event[]>([]);
  const [isLoading, setIsLoading]       = useState(true);
  const [showForm, setShowForm]         = useState(false);
  const [form, setForm]                 = useState<JudgeForm>(EMPTY_FORM);
  const [saving, setSaving]             = useState(false);
  const [error, setError]               = useState('');
  const [assignTarget, setAssignTarget] = useState<Judge | null>(null);

  const load = useCallback(() => {
    setIsLoading(true);
    Promise.all([judgesApi.getAll(), eventsApi.getAll()])
      .then(([jRes, eRes]) => {
        setJudges(jRes.data.data ?? []);
        setAllEvents(eRes.data.data ?? []);
      })
      .catch(console.error)
      .finally(() => setIsLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  const update = (k: keyof JudgeForm) =>
    (e: React.ChangeEvent<HTMLInputElement>) =>
      setForm((f) => ({ ...f, [k]: e.target.value }));

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(''); setSaving(true);
    try {
      await judgesApi.create(form);
      toast.success('Judge created! Use Assign Events to assign them to events.');
      setForm(EMPTY_FORM); setShowForm(false); load();
    } catch (err: unknown) {
      setError(
        (err as { response?: { data?: { error?: string } } }).response?.data?.error
          ?? 'Failed to create judge.'
      );
    } finally { setSaving(false); }
  }

  async function handleDeactivate(id: string, name: string) {
    if (!confirm(`Deactivate ${name}?`)) return;
    try {
      await judgesApi.deactivate(id);
      toast.success('Judge deactivated.');
      load();
    } catch { toast.error('Failed to deactivate judge.'); }
  }

  async function handleDelete(id: string, name: string) {
    if (!confirm(`Permanently delete ${name}? This cannot be undone.`)) return;
    try {
      await judgesApi.remove(id);
      toast.success('Judge deleted.');
      load();
    } catch { toast.error('Failed to delete judge.'); }
  }

  return (
    <div className="admin-page">
      {/* Header */}
      <header className="admin-page__header">
        <div>
          <h1 className="admin-page__title">Judges</h1>
          <p className="admin-page__subtitle">{judges.length} judge(s) registered</p>
        </div>
        <button
          id="add-judge-btn"
          className="btn btn--primary"
          onClick={() => setShowForm((v) => !v)}
        >
          <Plus size={16} /> Add Judge
        </button>
      </header>

      {/* Create form */}
      {showForm && (
        <form className="admin-form" onSubmit={handleCreate}>
          <h2 className="admin-form__title">New Judge</h2>
          {error && <div className="alert alert--error">{error}</div>}
          <div className="admin-form__grid">
            {([
              { id: 'j-name',  key: 'fullName'      as const, label: 'Full Name',        type: 'text',     placeholder: 'Dr. Jane Smith'     },
              { id: 'j-email', key: 'email'          as const, label: 'Email',            type: 'email',    placeholder: 'judge@example.com'  },
              { id: 'j-phone', key: 'phone'          as const, label: 'Phone',            type: 'tel',      placeholder: '+91 00000 00000'    },
              { id: 'j-dept',  key: 'department'     as const, label: 'Department',       type: 'text',     placeholder: 'e.g. Music, Dance'  },
              { id: 'j-pass',  key: 'plainPassword'  as const, label: 'Initial Password', type: 'password', placeholder: 'Min 8 characters'   },
            ] as const).map(({ id, key, label, type, placeholder }) => (
              <div key={id} className="admin-field">
                <label htmlFor={id} className="admin-field__label">{label}</label>
                <input
                  id={id} type={type} className="admin-field__input"
                  placeholder={placeholder} value={form[key]}
                  onChange={update(key)} required
                />
              </div>
            ))}
          </div>
          <p className="admin-form__hint">
            After creating the judge, use the <strong>Assign Events</strong> button in the
            table to assign them to specific events.
          </p>
          <div className="admin-form__actions">
            <button
              type="button" className="btn btn--ghost"
              onClick={() => { setShowForm(false); setError(''); }}
            >
              <X size={16} /> Cancel
            </button>
            <button
              id="create-judge-submit"
              type="submit"
              className="btn btn--primary"
              disabled={saving}
            >
              {saving ? <span className="btn__spinner" /> : <><Check size={16} /> Create Judge</>}
            </button>
          </div>
        </form>
      )}

      {/* Table */}
      {isLoading ? (
        <div className="page-loader"><div className="spinner" /></div>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Judge ID</th>
                <th>Name</th>
                <th>Email</th>
                <th>Department</th>
                <th>Assigned Events</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {judges.map((judge) => {
                const evCount = judge.assignedEvents?.length ?? 0;
                return (
                  <tr key={judge._id}>
                    <td><code className="mono">{judge.judgeId}</code></td>
                    <td><strong>{judge.fullName}</strong></td>
                    <td className="text-muted">{judge.email}</td>
                    <td>
                      <span className="badge badge--primary">{judge.department}</span>
                    </td>
                    <td>
                      {evCount === 0 ? (
                        <span className="assigned-events-empty">
                          <Link2Off size={13} /> None assigned
                        </span>
                      ) : (
                        <span className="assigned-events-count">
                          {evCount} event{evCount !== 1 ? 's' : ''}
                        </span>
                      )}
                    </td>
                    <td>
                      <span className={`badge ${judge.isActive ? 'badge--active' : 'badge--inactive'}`}>
                        {judge.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td>
                      <div className="table-actions">
                        <button
                          id={`assign-events-${judge._id}`}
                          className="table-btn table-btn--assign"
                          onClick={() => setAssignTarget(judge)}
                          aria-label={`Assign events to ${judge.fullName}`}
                          title="Assign Events"
                        >
                          <CalendarDays size={15} />
                        </button>
                        {judge.isActive && (
                          <button
                            className="table-btn table-btn--warn"
                            onClick={() => handleDeactivate(judge._id, judge.fullName)}
                            aria-label={`Deactivate ${judge.fullName}`}
                            title="Deactivate"
                          >
                            <UserX size={15} />
                          </button>
                        )}
                        <button
                          className="table-btn table-btn--danger"
                          onClick={() => handleDelete(judge._id, judge.fullName)}
                          aria-label={`Delete ${judge.fullName}`}
                          title="Delete"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {judges.length === 0 && (
                <tr>
                  <td colSpan={7} className="table-empty">
                    No judges found. Add one to get started.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Assign Events Modal */}
      {assignTarget && (
        <AssignEventsModal
          judge={assignTarget}
          allEvents={allEvents}
          onClose={() => setAssignTarget(null)}
          onSaved={load}
        />
      )}
    </div>
  );
}
