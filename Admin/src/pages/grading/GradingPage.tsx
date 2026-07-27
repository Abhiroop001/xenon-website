import { useEffect, useState } from 'react';
import { eventsApi, gradingApi, analyticsApi } from '../../api/admin.api';
import type { Event, GradingAttribute, LeaderboardEntry } from '../../types';
import { Plus, Trash2, Trophy, Check, X, Eye, FileText, Search, UserCheck, ShieldCheck, BarChart3, Filter } from 'lucide-react';
import toast from 'react-hot-toast';

export default function GradingPage() {
  const [events, setEvents]               = useState<Event[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<string>('');
  
  // Data states
  const [attributes, setAttributes]       = useState<GradingAttribute[]>([]);
  const [leaderboard, setLeaderboard]     = useState<LeaderboardEntry[]>([]);
  const [allGrades, setAllGrades]         = useState<any[]>([]);

  // Loading states
  const [attrLoading, setAttrLoading]     = useState(false);
  const [lbLoading, setLbLoading]         = useState(false);
  const [gradesLoading, setGradesLoading] = useState(false);

  // Tab & Filter states
  const [activeTab, setActiveTab]         = useState<'leaderboard' | 'allGrades'>('leaderboard');
  const [gradeSearch, setGradeSearch]     = useState('');

  // Attribute Form state
  const [showAttrForm, setShowAttrForm]   = useState(false);
  const [attrForm, setAttrForm]           = useState({ attributeName: '', maxScore: '', order: '' });
  const [saving, setSaving]               = useState(false);
  const [error, setError]                 = useState('');

  // User Grades Modal
  const [selectedUser, setSelectedUser]   = useState<LeaderboardEntry | null>(null);
  const [userGrades, setUserGrades]       = useState<any[]>([]);
  const [loadingUserGrades, setLoadingUserGrades] = useState(false);

  // Single Grade Record Inspection Modal
  const [inspectGrade, setInspectGrade]   = useState<any | null>(null);

  // Load all events on mount
  useEffect(() => {
    eventsApi.getAll()
      .then((res) => setEvents(res.data.data ?? []))
      .catch(console.error);
  }, []);

  // Load attributes, leaderboard & all judge grades when event is selected
  useEffect(() => {
    if (!selectedEvent) return;

    setAttrLoading(true);
    setLbLoading(true);
    setGradesLoading(true);

    // Fetch Grading Attributes
    gradingApi.getByEvent(selectedEvent)
      .then((res) => setAttributes(res.data.data ?? []))
      .catch(console.error)
      .finally(() => setAttrLoading(false));

    // Fetch Leaderboard
    analyticsApi.getLeaderboard(selectedEvent)
      .then((res) => setLeaderboard(res.data.data ?? []))
      .catch(console.error)
      .finally(() => setLbLoading(false));

    // Fetch All Judge Grades submitted for this event
    gradingApi.getEventGrades(selectedEvent)
      .then((res) => setAllGrades(res.data.data ?? []))
      .catch(console.error)
      .finally(() => setGradesLoading(false));
  }, [selectedEvent]);

  async function handleAddAttr(e: React.FormEvent) {
    e.preventDefault(); setError(''); setSaving(true);
    try {
      await gradingApi.create({
        eventId: selectedEvent,
        ...attrForm,
        maxScore: Number(attrForm.maxScore),
        order: Number(attrForm.order)
      });
      setAttrForm({ attributeName: '', maxScore: '', order: '' });
      setShowAttrForm(false);
      const res = await gradingApi.getByEvent(selectedEvent);
      setAttributes(res.data.data ?? []);
      toast.success('Grading attribute added');
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } }).response?.data?.error ?? 'Failed to add attribute.';
      setError(msg);
      toast.error(msg);
    } finally { setSaving(false); }
  }

  async function handleDeleteAttr(id: string) {
    if (!confirm('Remove this grading attribute?')) return;
    try {
      await gradingApi.remove(id);
      toast.success('Attribute removed');
      const res = await gradingApi.getByEvent(selectedEvent);
      setAttributes(res.data.data ?? []);
    } catch {
      toast.error('Failed to remove attribute');
    }
  }

  async function handlePublishLeaderboard() {
    if (!confirm('Finalize grades and compute rankings for participants?')) return;
    setLbLoading(true);
    try {
      const res = await analyticsApi.getLeaderboard(selectedEvent);
      setLeaderboard(res.data.data ?? []);
      toast.success('Leaderboard updated & published');
    } catch {
      toast.error('Failed to update leaderboard');
    } finally { setLbLoading(false); }
  }

  async function handleViewUserGrades(user: LeaderboardEntry) {
    setSelectedUser(user);
    setLoadingUserGrades(true);
    try {
      const res = await analyticsApi.getUserGrades(selectedEvent, user._id);
      setUserGrades(res.data.data ?? []);
    } catch {
      toast.error('Failed to load detailed grades for participant');
    } finally {
      setLoadingUserGrades(false);
    }
  }

  const totalMaxScore = attributes.reduce((s, a) => s + (a.maxScore || 0), 0);

  // Filtered all judge grades
  const filteredGrades = allGrades.filter((g) => {
    if (!gradeSearch.trim()) return true;
    const term = gradeSearch.toLowerCase();
    const judgeName = g.judgeId?.fullName?.toLowerCase() || '';
    const judgeIdStr = g.judgeId?.judgeId?.toLowerCase() || '';
    const userName = g.userId?.fullName?.toLowerCase() || '';
    const userEmail = g.userId?.email?.toLowerCase() || '';
    return judgeName.includes(term) || judgeIdStr.includes(term) || userName.includes(term) || userEmail.includes(term);
  });

  // Calculate quick metrics
  const uniqueJudges = new Set(allGrades.map((g) => g.judgeId?._id?.toString() || g.judgeId?.toString())).size;
  const uniqueUsersGraded = new Set(allGrades.map((g) => g.userId?._id?.toString() || g.userId?.toString())).size;
  const avgOverallScore = allGrades.length > 0
    ? (allGrades.reduce((sum, g) => sum + (g.totalScore || 0), 0) / allGrades.length).toFixed(1)
    : '0.0';

  return (
    <div className="admin-page">
      <header className="admin-page__header">
        <div>
          <h1 className="admin-page__title">Grading &amp; Judge Evaluations</h1>
          <p className="admin-page__subtitle">View all scores submitted by judges, manage rubrics, and publish rankings</p>
        </div>
      </header>

      {/* Event Selector */}
      <div className="admin-field" style={{ maxWidth: 420, marginBottom: 'var(--space-lg)' }}>
        <label htmlFor="select-event" className="admin-field__label">Select Competition Event</label>
        <select
          id="select-event"
          className="admin-field__select"
          value={selectedEvent}
          onChange={(e) => {
            setSelectedEvent(e.target.value);
            setLeaderboard([]);
            setAllGrades([]);
          }}
        >
          <option value="">-- Select an Event to View Grades --</option>
          {events.map((ev) => (
            <option key={ev._id} value={ev._id}>
              {ev.name} ({ev.department}) — [{ev.status.toUpperCase()}]
            </option>
          ))}
        </select>
      </div>

      {selectedEvent ? (
        <>
          {/* Quick Metrics Bar */}
          <div className="stats-grid" style={{ marginBottom: 'var(--space-xl)' }}>
            <div className="stat-card">
              <div className="stat-card__icon" style={{ background: 'rgba(124, 58, 237, 0.15)', color: '#8b5cf6' }}>
                <FileText size={20} />
              </div>
              <div className="stat-card__info">
                <span className="stat-card__label">Total Evaluations</span>
                <strong className="stat-card__value">{allGrades.length}</strong>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-card__icon" style={{ background: 'rgba(16, 185, 129, 0.15)', color: '#10b981' }}>
                <UserCheck size={20} />
              </div>
              <div className="stat-card__info">
                <span className="stat-card__label">Judges Who Graded</span>
                <strong className="stat-card__value">{uniqueJudges}</strong>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-card__icon" style={{ background: 'rgba(245, 158, 11, 0.15)', color: '#f59e0b' }}>
                <ShieldCheck size={20} />
              </div>
              <div className="stat-card__info">
                <span className="stat-card__label">Participants Evaluated</span>
                <strong className="stat-card__value">{uniqueUsersGraded}</strong>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-card__icon" style={{ background: 'rgba(59, 130, 246, 0.15)', color: '#3b82f6' }}>
                <BarChart3 size={20} />
              </div>
              <div className="stat-card__info">
                <span className="stat-card__label">Avg Awarded Score</span>
                <strong className="stat-card__value">{avgOverallScore} <span style={{ fontSize: '0.8rem', color: 'var(--clr-text-muted)' }}>/ {totalMaxScore || 100}</span></strong>
              </div>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div style={{ display: 'flex', gap: 'var(--space-md)', borderBottom: '1px solid var(--clr-border)', marginBottom: 'var(--space-xl)' }}>
            <button
              className={`sidebar__item ${activeTab === 'leaderboard' ? 'sidebar__item--active' : ''}`}
              style={{ padding: '0.6rem 1.2rem', borderRadius: 'var(--radius-md) var(--radius-md) 0 0', cursor: 'pointer' }}
              onClick={() => setActiveTab('leaderboard')}
            >
              <Trophy size={16} /> Leaderboard &amp; Rubrics
            </button>
            <button
              className={`sidebar__item ${activeTab === 'allGrades' ? 'sidebar__item--active' : ''}`}
              style={{ padding: '0.6rem 1.2rem', borderRadius: 'var(--radius-md) var(--radius-md) 0 0', cursor: 'pointer' }}
              onClick={() => setActiveTab('allGrades')}
            >
              <FileText size={16} /> All Judge Submitted Grades ({allGrades.length})
            </button>
          </div>

          {/* TAB 1: LEADERBOARD & RUBRICS */}
          {activeTab === 'leaderboard' && (
            <>
              {/* Grading Attributes Rubric Section */}
              <section className="admin-section">
                <div className="admin-section__header">
                  <div>
                    <h2 className="admin-section__title">Grading Rubric Attributes</h2>
                    <p className="text-muted" style={{ fontSize: '0.8125rem' }}>Evaluation criteria for judges</p>
                  </div>
                  <button id="add-attr-btn" className="btn btn--primary btn--sm" onClick={() => setShowAttrForm((v) => !v)}>
                    <Plus size={14} /> Add Criterion
                  </button>
                </div>

                {showAttrForm && (
                  <form className="admin-form admin-form--sm" onSubmit={handleAddAttr}>
                    {error && <div className="alert alert--error">{error}</div>}
                    <div className="admin-form__row">
                      <div className="admin-field">
                        <label htmlFor="attr-name" className="admin-field__label">Attribute Name</label>
                        <input id="attr-name" type="text" className="admin-field__input"
                          placeholder="e.g. Technical Execution" value={attrForm.attributeName}
                          onChange={(e) => setAttrForm((f) => ({ ...f, attributeName: e.target.value }))} required />
                      </div>
                      <div className="admin-field">
                        <label htmlFor="attr-max" className="admin-field__label">Max Score</label>
                        <input id="attr-max" type="number" className="admin-field__input"
                          placeholder="25" value={attrForm.maxScore}
                          onChange={(e) => setAttrForm((f) => ({ ...f, maxScore: e.target.value }))} required min={1} />
                      </div>
                      <div className="admin-field">
                        <label htmlFor="attr-order" className="admin-field__label">Display Order</label>
                        <input id="attr-order" type="number" className="admin-field__input"
                          placeholder="1" value={attrForm.order}
                          onChange={(e) => setAttrForm((f) => ({ ...f, order: e.target.value }))} required min={1} />
                      </div>
                    </div>
                    <div className="admin-form__actions">
                      <button type="button" className="btn btn--ghost" onClick={() => setShowAttrForm(false)}><X size={14} /> Cancel</button>
                      <button id="create-attr-submit" type="submit" className="btn btn--primary btn--sm" disabled={saving}>
                        {saving ? <span className="btn__spinner" /> : <><Check size={14} /> Save Criterion</>}
                      </button>
                    </div>
                  </form>
                )}

                {attrLoading ? (
                  <div className="page-loader" style={{ minHeight: 80 }}><div className="spinner" /></div>
                ) : (
                  <div className="attr-list">
                    {attributes.length === 0 ? (
                      <p className="text-muted">No rubric attributes added yet. Add criteria to enable grading.</p>
                    ) : (
                      attributes.sort((a, b) => a.order - b.order).map((attr) => (
                        <div key={attr._id} className="attr-row">
                          <span className="attr-row__order">#{attr.order}</span>
                          <span className="attr-row__name">{attr.attributeName}</span>
                          <span className="attr-row__max">Max Score: {attr.maxScore} pts</span>
                          <button className="table-btn table-btn--danger" onClick={() => handleDeleteAttr(attr._id)} aria-label={`Delete ${attr.attributeName}`}>
                            <Trash2 size={13} />
                          </button>
                        </div>
                      ))
                    )}
                    {attributes.length > 0 && (
                      <p className="attr-total">
                        Total Combined Rubric Score: <strong>{totalMaxScore} points</strong>
                      </p>
                    )}
                  </div>
                )}
              </section>

              {/* Leaderboard Section */}
              <section className="admin-section" style={{ marginTop: 'var(--space-xl)' }}>
                <div className="admin-section__header">
                  <div>
                    <h2 className="admin-section__title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <Trophy size={18} style={{ color: '#f59e0b' }} /> Event Standings &amp; Rankings
                    </h2>
                    <p className="text-muted" style={{ fontSize: '0.8125rem' }}>Aggregated average scores from all judge evaluations</p>
                  </div>
                  <button
                    id="publish-leaderboard-btn"
                    className="btn btn--primary btn--sm"
                    onClick={handlePublishLeaderboard}
                    disabled={lbLoading}
                  >
                    {lbLoading ? <span className="btn__spinner" /> : 'Re-calculate & Publish Rankings'}
                  </button>
                </div>

                {lbLoading ? (
                  <div className="page-loader" style={{ minHeight: 120 }}><div className="spinner" /></div>
                ) : leaderboard.length > 0 ? (
                  <div className="admin-table-wrap">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Rank</th>
                          <th>Participant Name</th>
                          <th>Email</th>
                          <th>Average Score</th>
                          <th>Judges Evaluated</th>
                          <th style={{ textAlign: 'right' }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {leaderboard.map((entry) => (
                          <tr key={entry._id} className={entry.rank && entry.rank <= 3 ? 'tr--top3' : ''}>
                            <td>
                              <span className={`rank-badge rank-badge--${entry.rank}`}>#{entry.rank}</span>
                            </td>
                            <td><strong>{entry.fullName}</strong></td>
                            <td className="text-muted">{entry.email}</td>
                            <td>
                              <strong style={{ color: 'var(--clr-primary-lt)', fontSize: '1.05rem' }}>
                                {entry.averageScore.toFixed(1)}
                              </strong>
                              <span className="text-muted" style={{ fontSize: '0.75rem' }}> / {totalMaxScore}</span>
                            </td>
                            <td>
                              <span className="badge badge--primary">{entry.judgesCount} judge(s)</span>
                            </td>
                            <td>
                              <div className="table-actions" style={{ justifyContent: 'flex-end' }}>
                                <button className="table-btn" title="View Detailed Judge Scores" onClick={() => handleViewUserGrades(entry)}>
                                  <Eye size={16} /> View Scores
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div style={{ textAlign: 'center', padding: '2rem', background: 'var(--clr-surface)', borderRadius: 'var(--radius-md)', border: '1px dashed var(--clr-border)' }}>
                    <p className="text-muted">No computed scores available yet. Click <strong>"Re-calculate &amp; Publish Rankings"</strong> after judges submit evaluations.</p>
                  </div>
                )}
              </section>
            </>
          )}

          {/* TAB 2: ALL JUDGE SUBMITTED GRADES */}
          {activeTab === 'allGrades' && (
            <section className="admin-section">
              <div className="admin-section__header" style={{ flexWrap: 'wrap', gap: 'var(--space-md)' }}>
                <div>
                  <h2 className="admin-section__title">All Individual Judge Evaluation Records</h2>
                  <p className="text-muted" style={{ fontSize: '0.8125rem' }}>Full record of every grade submitted by assigned judges</p>
                </div>

                {/* Filter Search */}
                <div style={{ position: 'relative', width: 280 }}>
                  <Search size={15} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--clr-text-muted)' }} />
                  <input
                    type="text"
                    className="admin-field__input"
                    style={{ paddingLeft: 34, fontSize: '0.8125rem' }}
                    placeholder="Search by Judge or Participant..."
                    value={gradeSearch}
                    onChange={(e) => setGradeSearch(e.target.value)}
                  />
                </div>
              </div>

              {gradesLoading ? (
                <div className="page-loader" style={{ minHeight: 150 }}><div className="spinner" /></div>
              ) : filteredGrades.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '3rem 1rem', background: 'var(--clr-surface)', borderRadius: 'var(--radius-md)', border: '1px dashed var(--clr-border)' }}>
                  <p className="text-muted">
                    {gradeSearch ? 'No evaluation records match your search filter.' : 'No judges have submitted grades for this event yet.'}
                  </p>
                </div>
              ) : (
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Judge Name &amp; Dept</th>
                        <th>Participant</th>
                        <th>Attribute Score Breakdown</th>
                        <th>Total Score</th>
                        <th>Submitted At</th>
                        <th style={{ textAlign: 'right' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredGrades.map((g) => (
                        <tr key={g._id}>
                          {/* Judge Info */}
                          <td>
                            <div><strong>{g.judgeId?.fullName || 'Unknown Judge'}</strong></div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--clr-primary-lt)' }}>
                              <code className="mono">{g.judgeId?.judgeId}</code> • {g.judgeId?.department || 'General'}
                            </div>
                          </td>

                          {/* Participant Info */}
                          <td>
                            <div><strong>{g.userId?.fullName || 'Unknown User'}</strong></div>
                            <div className="text-muted" style={{ fontSize: '0.75rem' }}>{g.userId?.email}</div>
                          </td>

                          {/* Attribute Scores Badges */}
                          <td>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', maxWidth: 360 }}>
                              {g.scores?.map((sc: any, idx: number) => (
                                <span
                                  key={idx}
                                  className="badge"
                                  style={{ background: 'var(--clr-surface-2)', border: '1px solid var(--clr-border)', fontSize: '0.75rem', padding: '2px 6px' }}
                                >
                                  {sc.attributeName}: <strong style={{ color: 'var(--clr-primary-lt)' }}>{sc.score}</strong>/{sc.maxScore}
                                </span>
                              ))}
                            </div>
                          </td>

                          {/* Total Score */}
                          <td>
                            <div style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--clr-success)' }}>
                              {g.totalScore}
                            </div>
                          </td>

                          {/* Submitted Date */}
                          <td className="text-muted" style={{ fontSize: '0.8125rem' }}>
                            {g.submittedAt ? new Date(g.submittedAt).toLocaleString() : 'N/A'}
                          </td>

                          {/* Actions */}
                          <td>
                            <div className="table-actions" style={{ justifyContent: 'flex-end' }}>
                              <button
                                className="table-btn"
                                title="Inspect Complete Evaluation"
                                onClick={() => setInspectGrade(g)}
                              >
                                <Eye size={16} /> Details
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}
        </>
      ) : (
        <div style={{ textAlign: 'center', padding: '4rem 1rem', background: 'var(--clr-surface)', borderRadius: 'var(--radius-lg)', border: '1px dashed var(--clr-border)' }}>
          <Filter size={32} style={{ color: 'var(--clr-primary-lt)', marginBottom: '1rem' }} />
          <h3 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: '0.5rem' }}>Select an Event Above</h3>
          <p className="text-muted" style={{ maxWidth: 450, margin: '0 auto' }}>
            Choose a competition event from the dropdown to review judge scores, manage rubric attributes, and calculate final rankings.
          </p>
        </div>
      )}

      {/* MODAL 1: Participant Detailed Grades Breakdown */}
      {selectedUser && (
        <div className="modal-overlay" onClick={() => setSelectedUser(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 600 }}>
            <header className="modal__header">
              <div className="modal__title-group">
                <div>
                  <h3 className="modal__title">Evaluations for {selectedUser.fullName}</h3>
                  <p className="modal__subtitle">Leaderboard Rank #{selectedUser.rank} • Avg Score: {selectedUser.averageScore.toFixed(1)}</p>
                </div>
              </div>
              <button className="modal__close" onClick={() => setSelectedUser(null)}>
                <X size={20} />
              </button>
            </header>
            <div className="modal__body">
              {loadingUserGrades ? (
                <div style={{ display: 'flex', justifyContent: 'center', padding: '2rem 0' }}>
                  <div className="spinner" />
                </div>
              ) : userGrades.length === 0 ? (
                <p className="text-muted" style={{ textAlign: 'center' }}>No detailed judge grades found.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {userGrades.map((grade) => (
                    <div key={grade._id} style={{ background: 'var(--clr-surface-2)', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--clr-border)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', borderBottom: '1px solid var(--clr-border)', paddingBottom: '0.5rem' }}>
                        <div>
                          <strong>{grade.judgeId?.fullName}</strong>
                          <div style={{ fontSize: '0.75rem', color: 'var(--clr-text-muted)' }}>
                            <code className="mono">{grade.judgeId?.judgeId}</code> • {grade.judgeId?.department} • {grade.judgeId?.email}
                          </div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--clr-primary-lt)' }}>
                            {grade.totalScore}
                          </div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--clr-text-muted)' }}>Total Score</div>
                        </div>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.8125rem' }}>
                        {grade.scores.map((score: any) => (
                          <div key={score.attributeId} style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span style={{ color: 'var(--clr-text-secondary)' }}>{score.attributeName}</span>
                            <span><strong>{score.score}</strong> <span style={{ color: 'var(--clr-text-muted)' }}>/ {score.maxScore}</span></span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: Single Judge Evaluation Inspection */}
      {inspectGrade && (
        <div className="modal-overlay" onClick={() => setInspectGrade(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 550 }}>
            <header className="modal__header">
              <div className="modal__title-group">
                <div>
                  <h3 className="modal__title">Judge Evaluation Record</h3>
                  <p className="modal__subtitle">Submitted on {new Date(inspectGrade.submittedAt).toLocaleString()}</p>
                </div>
              </div>
              <button className="modal__close" onClick={() => setInspectGrade(null)}>
                <X size={20} />
              </button>
            </header>
            <div className="modal__body" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', background: 'var(--clr-surface-2)', padding: '1rem', borderRadius: 'var(--radius-md)' }}>
                <div>
                  <span className="text-muted" style={{ fontSize: '0.75rem' }}>JUDGE</span>
                  <div><strong>{inspectGrade.judgeId?.fullName}</strong></div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--clr-text-muted)' }}>{inspectGrade.judgeId?.department}</div>
                </div>
                <div>
                  <span className="text-muted" style={{ fontSize: '0.75rem' }}>PARTICIPANT</span>
                  <div><strong>{inspectGrade.userId?.fullName}</strong></div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--clr-text-muted)' }}>{inspectGrade.userId?.email}</div>
                </div>
              </div>

              <div style={{ background: 'var(--clr-surface-2)', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--clr-border)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                  <span style={{ fontWeight: 600 }}>Attribute Scores Breakdown</span>
                  <span style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--clr-success)' }}>
                    Total: {inspectGrade.totalScore} pts
                  </span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {inspectGrade.scores?.map((sc: any, idx: number) => {
                    const pct = Math.round((sc.score / (sc.maxScore || 1)) * 100);
                    return (
                      <div key={idx}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8125rem', marginBottom: '3px' }}>
                          <span>{sc.attributeName}</span>
                          <span><strong>{sc.score}</strong> / {sc.maxScore} ({pct}%)</span>
                        </div>
                        <div style={{ width: '100%', height: 6, background: 'rgba(255,255,255,0.08)', borderRadius: 3, overflow: 'hidden' }}>
                          <div style={{ width: `${pct}%`, height: '100%', background: 'var(--clr-primary-lt)', borderRadius: 3 }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
