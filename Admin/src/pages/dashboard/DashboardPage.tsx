import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { analyticsApi, eventsApi } from '../../api/admin.api';
import type { AnalyticsOverview, Event, LeaderboardEntry } from '../../types';
import { Users, CalendarDays, FileText, Star, FolderOpen, UserCheck, Trophy, Medal } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, CartesianGrid } from 'recharts';

const STAT_CARDS = [
  { key: 'users',         label: 'Total Users',         icon: Users,       color: '#6366f1', path: '/users' },
  { key: 'judges',        label: 'Judges',              icon: UserCheck,   color: '#f59e0b', path: '/judges' },
  { key: 'programs',      label: 'Active Programs',     icon: FolderOpen,  color: '#06b6d4', path: '/programs' },
  { key: 'events',        label: 'Events',              icon: CalendarDays,color: '#8b5cf6', path: '/events' },
  { key: 'registrations', label: 'Registrations',       icon: FileText,    color: '#10b981', path: '/analytics' },
  { key: 'submissions',   label: 'Submissions',         icon: FileText,    color: '#ec4899', path: '/analytics' },
  { key: 'grades',        label: 'Grades Submitted',    icon: Star,        color: '#f97316', path: '/grading' },
] as const;

const BAR_COLORS = ['#6366f1','#8b5cf6','#ec4899','#f59e0b','#10b981','#06b6d4'];

export default function DashboardPage() {
  const [data, setData]       = useState<AnalyticsOverview | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  
  // Leaderboard states
  const [events, setEvents] = useState<Event[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string>('');
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [isLoadingLeaderboard, setIsLoadingLeaderboard] = useState(false);

  useEffect(() => {
    Promise.all([
      analyticsApi.getOverview(),
      eventsApi.getAll()
    ])
      .then(([overviewRes, eventsRes]) => {
        setData(overviewRes.data.data ?? null);
        const evts = eventsRes.data.data ?? [];
        setEvents(evts);
        if (evts.length > 0) {
          setSelectedEventId(evts[0]._id);
        }
      })
      .catch(console.error)
      .finally(() => setIsLoading(false));
  }, []);

  useEffect(() => {
    if (!selectedEventId) return;
    setIsLoadingLeaderboard(true);
    analyticsApi.getLeaderboard(selectedEventId)
      .then(res => setLeaderboard(res.data.data ?? []))
      .catch(console.error)
      .finally(() => setIsLoadingLeaderboard(false));
  }, [selectedEventId]);

  if (isLoading) return <div className="page-loader"><div className="spinner" /></div>;

  return (
    <div className="admin-page">
      <header className="admin-page__header">
        <h1 className="admin-page__title">Dashboard</h1>
        <p className="admin-page__subtitle">Xenon Society — Live Overview</p>
      </header>

      {/* Stat grid */}
      <div className="stat-grid">
        {STAT_CARDS.map(({ key, label, icon: Icon, color, path }) => (
          <Link key={key} to={path} className="stat-card stat-card--clickable">
            <div className="stat-card__icon" style={{ background: `${color}18`, color }}>
              <Icon size={22} />
            </div>
            <div>
              <p className="stat-card__value">
                {data?.totals[key as keyof typeof data.totals] ?? 0}
              </p>
              <p className="stat-card__label">{label}</p>
            </div>
          </Link>
        ))}
      </div>

      {/* Event-wise Leaderboard */}
      <section className="admin-section leaderboard-section">
        <header className="admin-section__header" style={{ flexWrap: 'wrap', gap: 16 }}>
          <h2 className="admin-section__title">
            <Trophy size={18} style={{ color: '#f59e0b' }} />
            Event Leaderboard
          </h2>
          <select
            className="admin-field__select"
            style={{ width: 'auto', minWidth: 200 }}
            value={selectedEventId}
            onChange={e => setSelectedEventId(e.target.value)}
          >
            {events.map(ev => (
              <option key={ev._id} value={ev._id}>{ev.name} ({ev.department})</option>
            ))}
          </select>
        </header>

        {isLoadingLeaderboard ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 40 }}><div className="spinner" /></div>
        ) : leaderboard.length === 0 ? (
          <div className="table-empty">No grading data available for this event yet.</div>
        ) : (
          <div className="leaderboard">
            {/* Podium for Top 3 */}
            <div className="podium">
              {[1, 0, 2].map((rankIndex) => {
                const user = leaderboard[rankIndex];
                if (!user) return <div key={rankIndex} className="podium__place podium__place--empty" />;
                const isFirst = rankIndex === 0;
                const isSecond = rankIndex === 1;
                const isThird = rankIndex === 2;
                return (
                  <div key={user._id} className={`podium__place podium__place--${rankIndex + 1}`}>
                    <div className="podium__avatar-wrap">
                      {isFirst && <Trophy className="podium__crown" size={28} color="#fbbf24" />}
                      {isSecond && <Medal className="podium__crown" size={24} color="#94a3b8" />}
                      {isThird && <Medal className="podium__crown" size={24} color="#b45309" />}
                      <div className="podium__avatar">{user.fullName.charAt(0)}</div>
                    </div>
                    <p className="podium__name text-clamp">{user.fullName}</p>
                    <div className="podium__score-box">
                      <span className="podium__score">{user.averageScore.toFixed(1)}</span>
                      <span className="podium__pts">pts</span>
                    </div>
                    <p className="podium__judges">Avg from {user.judgesCount} judge(s)</p>
                  </div>
                );
              })}
            </div>

            {/* List for Rank 4+ */}
            {leaderboard.length > 3 && (
              <div className="leaderboard-list">
                {leaderboard.slice(3).map((user, idx) => (
                  <div key={user._id} className="leaderboard-row">
                    <div className="leaderboard-row__rank">{idx + 4}</div>
                    <div className="leaderboard-row__avatar">{user.fullName.charAt(0)}</div>
                    <div className="leaderboard-row__info">
                      <p className="leaderboard-row__name">{user.fullName}</p>
                      <p className="leaderboard-row__email">{user.email}</p>
                    </div>
                    <div className="leaderboard-row__score">
                      <span className="score-val">{user.averageScore.toFixed(1)}</span>
                      <span className="score-lbl">pts</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Registrations per event chart */}
      {(data?.registrationsPerEvent?.length ?? 0) > 0 && (
        <div className="chart-card">
          <h2 className="chart-card__title">Registrations per Event Breakdown</h2>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={data!.registrationsPerEvent} margin={{ top: 12, right: 16, left: -10, bottom: 50 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.07)" vertical={false} />
              <XAxis
                dataKey="eventName"
                tick={{ fill: '#c0c0d8', fontSize: 11, fontWeight: 500 }}
                angle={-30}
                textAnchor="end"
                interval={0}
              />
              <YAxis tick={{ fill: '#c0c0d8', fontSize: 11, fontWeight: 500 }} allowDecimals={false} />
              <Tooltip
                contentStyle={{ background: '#121224', border: '1px solid rgba(139, 92, 246, 0.4)', borderRadius: 10, color: '#ffffff', boxShadow: '0 12px 32px rgba(0,0,0,0.6)' }}
                cursor={{ fill: 'rgba(124, 58, 237, 0.1)' }}
              />
              <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                {data!.registrationsPerEvent.map((_, i) => (
                  <Cell key={i} fill={BAR_COLORS[i % BAR_COLORS.length]!} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
