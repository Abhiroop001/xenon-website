import { useEffect, useState } from 'react';
import { analyticsApi, eventsApi, programsApi } from '../../api/admin.api';
import type { AnalyticsOverview, Event, Program } from '../../types';
import {
  BarChart, Bar, AreaChart, Area, PieChart, Pie, Cell,
  XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend
} from 'recharts';
import { TrendingUp, Users, FileText, Award, Calendar, Filter, Layers, BarChart2 } from 'lucide-react';

export default function AnalyticsPage() {
  const [overview, setOverview]     = useState<AnalyticsOverview | null>(null);
  const [events, setEvents]         = useState<Event[]>([]);
  const [programs, setPrograms]     = useState<Program[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<string>('ALL');
  const [isLoading, setIsLoading]   = useState(true);

  useEffect(() => {
    Promise.all([
      analyticsApi.getOverview(),
      eventsApi.getAll(),
      programsApi.getAll()
    ])
      .then(([overviewRes, eventsRes, programsRes]) => {
        setOverview(overviewRes.data.data ?? null);
        setEvents(eventsRes.data.data ?? []);
        setPrograms(programsRes.data.data ?? []);
      })
      .catch(console.error)
      .finally(() => setIsLoading(false));
  }, []);

  if (isLoading) return <div className="page-loader"><div className="spinner" /></div>;

  // Filtered events based on selection
  const activeEventsList = selectedEvent === 'ALL'
    ? events
    : events.filter((e) => e._id === selectedEvent);

  // 1. Chart Data: Event-wise Registrations vs Submissions Comparison
  const eventComparisonData = activeEventsList.map((e) => ({
    name: e.name.length > 15 ? e.name.substring(0, 15) + '...' : e.name,
    fullName: e.name,
    registrations: e.registrationCount || 0,
    submissions: e.submissionCount || 0,
    department: e.department,
  }));

  // 2. Chart Data: Event Status Breakdown
  const statusCounts = events.reduce((acc, e) => {
    acc[e.status] = (acc[e.status] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const eventStatusData = [
    { name: 'Upcoming',  value: statusCounts['upcoming']  || 0, color: '#f59e0b' },
    { name: 'Active',    value: statusCounts['active']    || 0, color: '#10b981' },
    { name: 'Grading',   value: statusCounts['grading']   || 0, color: '#8b5cf6' },
    { name: 'Completed', value: statusCounts['completed'] || 0, color: '#64748b' },
  ].filter((d) => d.value > 0);

  // 3. Dynamic Time Series Activity Trend (Past 7 Days from DB)
  const timeSeriesData = overview?.activityVelocity && overview.activityVelocity.length > 0
    ? overview.activityVelocity
    : [
        { day: 'Sun', submissions: 0, registrations: 0 },
        { day: 'Mon', submissions: 0, registrations: 0 },
        { day: 'Tue', submissions: 0, registrations: 0 },
        { day: 'Wed', submissions: 0, registrations: 0 },
        { day: 'Thu', submissions: 0, registrations: 0 },
        { day: 'Fri', submissions: 0, registrations: 0 },
        { day: 'Sat', submissions: 0, registrations: 0 },
      ];

  // Calculated totals
  const totalRegs = overview?.totals.registrations ?? events.reduce((s, e) => s + (e.registrationCount || 0), 0);
  const totalSubs = overview?.totals.submissions ?? events.reduce((s, e) => s + (e.submissionCount || 0), 0);
  const conversionRate = totalRegs > 0 ? ((totalSubs / totalRegs) * 100).toFixed(1) : '0.0';

  return (
    <div className="admin-page">
      <header className="admin-page__header" style={{ flexWrap: 'wrap', gap: 'var(--space-md)' }}>
        <div>
          <h1 className="admin-page__title">Analytics &amp; Visualizations</h1>
          <p className="admin-page__subtitle">Event-wise metrics, submission rates, and competition breakdown</p>
        </div>

        {/* Event Filter Dropdown */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-sm)' }}>
          <Filter size={16} style={{ color: 'var(--clr-primary-lt)' }} />
          <select
            id="analytics-event-filter"
            className="admin-field__select"
            style={{ width: 'auto', minWidth: 220 }}
            value={selectedEvent}
            onChange={(e) => setSelectedEvent(e.target.value)}
          >
            <option value="ALL">🌐 All Events Combined ({events.length})</option>
            {events.map((ev) => (
              <option key={ev._id} value={ev._id}>
                {ev.name} ({ev.department})
              </option>
            ))}
          </select>
        </div>
      </header>

      {/* Summary Highlight Cards */}
      <div className="stat-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))' }}>
        <div className="stat-card">
          <div className="stat-card__icon" style={{ background: 'rgba(124,58,237,0.15)', color: '#8b5cf6' }}>
            <Layers size={22} />
          </div>
          <div>
            <p className="stat-card__value">{programs.length}</p>
            <p className="stat-card__label">Active Programs</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-card__icon" style={{ background: 'rgba(6,182,212,0.15)', color: '#06b6d4' }}>
            <Calendar size={22} />
          </div>
          <div>
            <p className="stat-card__value">{events.length}</p>
            <p className="stat-card__label">Total Events</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-card__icon" style={{ background: 'rgba(16,185,129,0.15)', color: '#10b981' }}>
            <Users size={22} />
          </div>
          <div>
            <p className="stat-card__value">{totalRegs}</p>
            <p className="stat-card__label">Event Registrations</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-card__icon" style={{ background: 'rgba(236,72,153,0.15)', color: '#ec4899' }}>
            <FileText size={22} />
          </div>
          <div>
            <p className="stat-card__value">{totalSubs}</p>
            <p className="stat-card__label">Project Submissions</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-card__icon" style={{ background: 'rgba(245,158,11,0.15)', color: '#f59e0b' }}>
            <TrendingUp size={22} />
          </div>
          <div>
            <p className="stat-card__value">{conversionRate}%</p>
            <p className="stat-card__label">Submission Turnout Rate</p>
          </div>
        </div>
      </div>

      {/* Primary Event-wise Visualization Charts */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(480px, 1fr))', gap: 'var(--space-xl)' }}>
        
        {/* CHART 1: Event Registrations vs Submissions Comparison */}
        <div className="chart-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-lg)' }}>
            <div>
              <h2 className="chart-card__title" style={{ marginBottom: 2, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <BarChart2 size={18} style={{ color: '#a78bfa' }} /> Event-Wise Participation Comparison
              </h2>
              <p className="text-muted" style={{ fontSize: '0.75rem' }}>Registrations vs Submissions per Competition Event</p>
            </div>
          </div>

          {eventComparisonData.length === 0 ? (
            <div className="table-empty">No event data available for comparison.</div>
          ) : (
            <ResponsiveContainer width="100%" height={320}>
              <BarChart data={eventComparisonData} margin={{ top: 15, right: 15, left: -10, bottom: 45 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.07)" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fill: '#b4b4d0', fontSize: 11, fontWeight: 500 }}
                  angle={-25}
                  textAnchor="end"
                  interval={0}
                />
                <YAxis tick={{ fill: '#b4b4d0', fontSize: 11, fontWeight: 500 }} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ background: '#121224', border: '1px solid rgba(139, 92, 246, 0.4)', borderRadius: 10, color: '#ffffff', boxShadow: '0 12px 32px rgba(0,0,0,0.6)' }}
                  cursor={{ fill: 'rgba(167, 139, 250, 0.1)' }}
                />
                <Legend wrapperStyle={{ paddingTop: 12, fontSize: 12, color: '#e0e0f8' }} />
                <Bar dataKey="registrations" name="Registrations" fill="#a78bfa" radius={[6, 6, 0, 0]} />
                <Bar dataKey="submissions" name="Submissions" fill="#34d399" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* CHART 2: Event Status Distribution */}
        <div className="chart-card">
          <div style={{ marginBottom: 'var(--space-lg)' }}>
            <h2 className="chart-card__title" style={{ marginBottom: 2, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Award size={18} style={{ color: '#fbbf24' }} /> Event Status Breakdown
            </h2>
            <p className="text-muted" style={{ fontSize: '0.75rem' }}>Distribution of competition lifecycle stages</p>
          </div>

          {eventStatusData.length === 0 ? (
            <div className="table-empty">No status data available.</div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-around', flexWrap: 'wrap', minHeight: 300 }}>
              <ResponsiveContainer width="55%" height={260}>
                <PieChart>
                  <Pie
                    data={eventStatusData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={95}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {eventStatusData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ background: '#121224', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 10, color: '#ffffff', boxShadow: '0 12px 32px rgba(0,0,0,0.6)' }}
                  />
                </PieChart>
              </ResponsiveContainer>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-sm)', minWidth: 160 }}>
                {eventStatusData.map((st) => (
                  <div key={st.name} style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-sm)', fontSize: '0.8125rem' }}>
                    <span style={{ width: 12, height: 12, borderRadius: '50%', background: st.color, display: 'inline-block', boxShadow: `0 0 8px ${st.color}80` }} />
                    <span style={{ color: '#c0c0d8', flex: 1, fontWeight: 500 }}>{st.name}</span>
                    <strong style={{ color: '#ffffff', fontSize: '0.9375rem' }}>{st.value}</strong>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* CHART 3: Submissions & Registrations Activity Trend */}
      <div className="chart-card" style={{ marginTop: 'var(--space-xl)' }}>
        <div style={{ marginBottom: 'var(--space-lg)' }}>
          <h2 className="chart-card__title" style={{ marginBottom: 2, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <TrendingUp size={18} style={{ color: '#34d399' }} /> Activity Velocity (Past 7 Days)
          </h2>
          <p className="text-muted" style={{ fontSize: '0.75rem' }}>Daily registration vs submission activity trend</p>
        </div>

        <ResponsiveContainer width="100%" height={290}>
          <AreaChart data={timeSeriesData} margin={{ top: 10, right: 15, left: -10, bottom: 0 }}>
            <defs>
              <linearGradient id="colorReg" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#a78bfa" stopOpacity={0.45} />
                <stop offset="95%" stopColor="#a78bfa" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="colorSub" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#34d399" stopOpacity={0.45} />
                <stop offset="95%" stopColor="#34d399" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.07)" vertical={false} />
            <XAxis dataKey="day" tick={{ fill: '#b4b4d0', fontSize: 12, fontWeight: 500 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill: '#b4b4d0', fontSize: 12, fontWeight: 500 }} axisLine={false} tickLine={false} />
            <Tooltip
              contentStyle={{ background: '#121224', border: '1px solid rgba(167, 139, 250, 0.4)', borderRadius: 10, color: '#ffffff', boxShadow: '0 12px 32px rgba(0,0,0,0.6)' }}
            />
            <Legend wrapperStyle={{ paddingTop: 12, fontSize: 12, color: '#e0e0f8' }} />
            <Area type="monotone" dataKey="registrations" name="Registrations" stroke="#a78bfa" strokeWidth={3} fillOpacity={1} fill="url(#colorReg)" />
            <Area type="monotone" dataKey="submissions" name="Submissions" stroke="#34d399" strokeWidth={3} fillOpacity={1} fill="url(#colorSub)" />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Event Breakdown Table */}
      <section className="admin-section" style={{ marginTop: 'var(--space-xl)' }}>
        <div className="admin-section__header">
          <h2 className="admin-section__title">Event Performance Overview Table</h2>
        </div>

        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Event Name</th>
                <th>Department</th>
                <th>Status</th>
                <th>Registrations</th>
                <th>Submissions</th>
                <th>Submission Rate</th>
              </tr>
            </thead>
            <tbody>
              {activeEventsList.map((ev) => {
                const regs = ev.registrationCount || 0;
                const subs = ev.submissionCount || 0;
                const rate = regs > 0 ? Math.round((subs / regs) * 100) : 0;
                return (
                  <tr key={ev._id}>
                    <td><strong>{ev.name}</strong></td>
                    <td className="text-muted">{ev.department}</td>
                    <td>
                      <span className={`badge badge--${ev.status === 'active' ? 'active' : ev.status === 'upcoming' ? 'upcoming' : 'primary'}`}>
                        {ev.status.toUpperCase()}
                      </span>
                    </td>
                    <td><strong>{regs}</strong></td>
                    <td><strong>{subs}</strong></td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <div style={{ width: 60, height: 6, background: 'rgba(255,255,255,0.08)', borderRadius: 3, overflow: 'hidden' }}>
                          <div style={{ width: `${rate}%`, height: '100%', background: rate > 50 ? '#10b981' : '#f59e0b', borderRadius: 3 }} />
                        </div>
                        <span style={{ fontSize: '0.8125rem', fontWeight: 600 }}>{rate}%</span>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {activeEventsList.length === 0 && (
                <tr><td colSpan={6} className="table-empty">No events found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
