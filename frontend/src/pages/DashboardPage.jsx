import { useEffect, useMemo, useState } from 'react';
import NavBar from '../components/NavBar.jsx';
import api from '../services/api.js';
import { getStoredUser } from '../services/authStorage.js';

function getDailyCompletions(tasks) {
  const dayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const today = new Date();

  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(today);
    date.setDate(today.getDate() - (6 - index));

    const value = tasks.filter((task) => {
      if (task.status !== 'Completed') {
        return false;
      }

      const sourceDate = task.updatedAt || task.createdAt;
      if (!sourceDate) {
        return false;
      }

      return new Date(sourceDate).toDateString() === date.toDateString();
    }).length;

    return {
      label: dayLabels[date.getDay()],
      value
    };
  });
}

const EMPTY_MANAGER_OVERVIEW = {
  summary: { teamMembers: 0, assigned: 0, inFlight: 0, completed: 0, overdue: 0, dueSoon: 0 },
  teamMembers: [],
  recentAssignments: [],
  attentionItems: []
};

function DashboardPage() {
  const storedUser = useMemo(() => getStoredUser(), []);
  const role = storedUser?.role === 'user' ? 'member' : (storedUser?.role || 'member');
  const isManager = role === 'manager';

  const [tasks, setTasks] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [managerOverview, setManagerOverview] = useState(EMPTY_MANAGER_OVERVIEW);
  const [error, setError] = useState('');

  const today = useMemo(() => new Date(), []);
  const weekDays = useMemo(() => {
    const dow = today.getDay();
    const monday = new Date(today);
    monday.setDate(today.getDate() - (dow === 0 ? 6 : dow - 1));
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      return d;
    });
  }, [today]);

  useEffect(() => {
    const load = async () => {
      try {
        const requests = [
          api.get('/api/tasks'),
          api.get('/api/tasks/notifications'),
        ];
        if (isManager) requests.push(api.get('/api/tasks/manager-overview'));

        const [{ data: tasksData }, { data: notifData }, mgrRes] = await Promise.all(requests);
        setTasks(tasksData);
        setNotifications(notifData.notifications || []);
        if (mgrRes?.data) setManagerOverview(mgrRes.data);
      } catch (err) {
        setError(err.response?.data?.message || 'Could not load dashboard data');
      }
    };
    load();
  }, [isManager]);

  const stats = useMemo(() => {
    const total = tasks.length;
    const completed = tasks.filter((t) => t.status === 'Completed').length;
    const pending = total - completed;
    const completionRate = total === 0 ? 0 : Math.round((completed / total) * 100);
    const dailyCompletions = getDailyCompletions(tasks);
    const peakCompletions = Math.max(...dailyCompletions.map((d) => d.value), 1);
    const overdue = tasks.filter((t) => t.status === 'Pending' && t.dueDate && new Date(t.dueDate + 'T00:00:00') < today).length;
    return { total, completed, pending, completionRate, dailyCompletions, peakCompletions, overdue };
  }, [tasks, today]);

  const fallbackAlerts = useMemo(() => {
    const inSevenDays = new Date(today);
    inSevenDays.setDate(today.getDate() + 7);

    return tasks
      .filter((task) => task.status === 'Pending' && task.dueDate)
      .filter((task) => {
        const dueDate = new Date(`${task.dueDate}T00:00:00`);
        return dueDate >= today && dueDate <= inSevenDays;
      })
      .sort((a, b) => new Date(`${a.dueDate}T00:00:00`) - new Date(`${b.dueDate}T00:00:00`))
      .slice(0, 6);
  }, [tasks, today]);

  const personalTasks = useMemo(() => (
    tasks
      .filter((t) => t.status === 'Pending')
      .sort((a, b) => {
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return new Date(`${a.dueDate}T00:00:00`) - new Date(`${b.dueDate}T00:00:00`);
      })
      .slice(0, 5)
  ), [tasks]);

  const mgrRate = managerOverview.summary.assigned === 0 ? 0
    : Math.round((managerOverview.summary.completed / managerOverview.summary.assigned) * 100);
  const mgrPeak = Math.max(...managerOverview.teamMembers.map((m) => m.pending), 1);

  const tasksByDate = useMemo(() => {
    const map = {};
    tasks.forEach((task) => {
      if (task.dueDate) {
        if (!map[task.dueDate]) map[task.dueDate] = [];
        map[task.dueDate].push(task);
      }
    });
    return map;
  }, [tasks]);

  const toDateKey = (d) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

  const isToday = (d) => d.toDateString() === today.toDateString();

  const chipClass = (task, dayDate) => {
    if (task.status === 'Completed') return 'cal-chip cal-chip-done';
    if (new Date(task.dueDate + 'T00:00:00') < today) return 'cal-chip cal-chip-overdue';
    if (isToday(dayDate)) return 'cal-chip cal-chip-today';
    return 'cal-chip cal-chip-upcoming';
  };

  const MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const DAY = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  const weekLabel = (() => {
    const s = weekDays[0];
    const e = weekDays[6];
    return s.getMonth() === e.getMonth()
      ? `${MONTH[s.getMonth()]} ${s.getDate()}–${e.getDate()}, ${s.getFullYear()}`
      : `${MONTH[s.getMonth()]} ${s.getDate()} – ${MONTH[e.getMonth()]} ${e.getDate()}, ${e.getFullYear()}`;
  })();

  /* ── MANAGER SECTIONS ── */
  const managerView = (
    <>
      {/* KPI row */}
      <section className="dash-analytics-row mgr-two-col">
        <article className="card analytics-card">
          <div className="section-heading">
            <div><p className="eyebrow">Delegation</p><h3>Assignment completion</h3></div>
          </div>
          <div className="progress-visual">
            <div
              className="progress-ring"
              style={{ background: `conic-gradient(var(--button-primary) 0 ${mgrRate}%, var(--surface-soft) ${mgrRate}% 100%)` }}
            >
              <div><strong>{mgrRate}%</strong><span>Delivered</span></div>
            </div>
            <div className="progress-legend">
              <div>
                <span className="legend-dot complete" />
                <div><strong>{managerOverview.summary.completed}</strong><p>Completed</p></div>
              </div>
              <div>
                <span className="legend-dot pending" />
                <div><strong>{managerOverview.summary.inFlight}</strong><p>In progress</p></div>
              </div>
              <div>
                <span className="legend-dot overdue" />
                <div><strong>{managerOverview.summary.overdue}</strong><p>Overdue</p></div>
              </div>
            </div>
          </div>
        </article>

        <article className="card analytics-card">
          <div className="section-heading">
            <div><p className="eyebrow">Capacity</p><h3>Team workload</h3></div>
          </div>
          {managerOverview.teamMembers.length > 0 ? (
            <div className="team-load-list">
              {managerOverview.teamMembers.map((m) => (
                <div key={m.id} className="team-load-row">
                  <div className="team-load-meta">
                    <strong>{m.name}</strong>
                    <small>{m.pending} pending · {m.completed} done{m.overdue > 0 ? ` · ${m.overdue} overdue` : ''}</small>
                  </div>
                  <div className="team-load-track">
                    <span style={{ width: `${Math.max((m.pending / mgrPeak) * 100, 6)}%` }} />
                  </div>
                </div>
              ))}
            </div>
          ) : <p className="muted-note">No members available for assignment yet.</p>}
        </article>
      </section>

      {/* Watchlist + recent */}
      <section className="mgr-panel-grid">
        <article className="card">
          <div className="section-heading">
            <div><p className="eyebrow">Watchlist</p><h3>Assignments needing attention</h3></div>
          </div>
          {managerOverview.attentionItems.length > 0 ? (
            <ul className="notification-list">
              {managerOverview.attentionItems.map((t) => (
                <li key={t.id}>
                  <div>
                    <strong>{t.title}</strong>
                    <small>
                      {t.owner?.name ? `Assigned to ${t.owner.name}` : 'Assigned task'}
                      {t.dueDate ? ` · Due ${new Date(t.dueDate).toLocaleDateString()}` : ''}
                    </small>
                  </div>
                  <span className={`status-badge ${t.urgency === 'overdue' ? 'danger' : 'warning'}`}>
                    {t.urgency === 'overdue' ? 'Overdue' : 'Due soon'}
                  </span>
                </li>
              ))}
            </ul>
          ) : <p className="muted-note">Nothing urgent. Overdue or nearly-due delegated tasks will appear here.</p>}
        </article>

        <article className="card">
          <div className="section-heading">
            <div><p className="eyebrow">Recent activity</p><h3>Latest delegated tasks</h3></div>
          </div>
          {managerOverview.recentAssignments.length > 0 ? (
            <ul className="timeline-list">
              {managerOverview.recentAssignments.map((t) => (
                <li key={t.id}>
                  <div>
                    <strong>{t.title}</strong>
                    <small>{t.owner?.name ? `→ ${t.owner.name}` : 'Assigned'}</small>
                  </div>
                  <span className={`status-badge ${t.status === 'Completed' ? 'success' : 'neutral'}`}>
                    {t.dueDate ? new Date(t.dueDate).toLocaleDateString() : t.status}
                  </span>
                </li>
              ))}
            </ul>
          ) : <p className="muted-note">Assigned tasks will appear here once you delegate work from the Tasks page.</p>}
        </article>
      </section>

      {/* Personal tasks strip */}
      <section className="card mgr-personal-card">
        <div className="section-heading">
          <div><p className="eyebrow">Your own tasks</p><h3>Personal workload</h3></div>
        </div>
        {personalTasks.length > 0 ? (
          <ul className="task-list">
            {personalTasks.map((t) => (
              <li key={t.id}>
                <div>
                  <h4>{t.title}</h4>
                  <small>{t.dueDate ? `Due ${new Date(t.dueDate).toLocaleDateString()}` : 'No due date'}</small>
                </div>
                <span className="status-badge neutral">{t.status}</span>
              </li>
            ))}
          </ul>
        ) : <p className="muted-note">You have no personal tasks at the moment.</p>}
      </section>
    </>
  );

  /* ── MEMBER SECTIONS ── */
  const memberView = (
    <>
      <section className="card cal-card">
        <div className="cal-header-strip">
          {weekDays.map((day, i) => (
            <div key={i} className={`cal-col-head${isToday(day) ? ' cal-col-head-today' : ''}`}>
              <span className="cal-dow">{DAY[i]}</span>
              <span className={`cal-date-num${isToday(day) ? ' cal-date-today' : ''}`}>{day.getDate()}</span>
            </div>
          ))}
        </div>
        <div className="cal-body-grid">
          {weekDays.map((day, i) => {
            const dayTasks = tasksByDate[toDateKey(day)] || [];
            return (
              <div key={i} className={`cal-col-body${isToday(day) ? ' cal-col-body-today' : ''}`}>
                {dayTasks.length === 0
                  ? <span className="cal-empty">—</span>
                  : dayTasks.map((task) => (
                    <div key={task.id} className={chipClass(task, day)}>
                      <span className="cal-chip-title">{task.title}</span>
                      <span className="cal-chip-status">{task.status}</span>
                    </div>
                  ))}
              </div>
            );
          })}
        </div>
      </section>

      <section className="dash-analytics-row">
        <article className="card analytics-card">
          <div className="section-heading">
            <div><p className="eyebrow">Progress</p><h3>Completion split</h3></div>
          </div>
          <div className="progress-visual">
            <div
              className="progress-ring"
              style={{ background: `conic-gradient(var(--button-primary) 0 ${stats.completionRate}%, var(--surface-soft) ${stats.completionRate}% 100%)` }}
            >
              <div><strong>{stats.completionRate}%</strong><span>Done</span></div>
            </div>
            <div className="progress-legend">
              <div>
                <span className="legend-dot complete" />
                <div><strong>{stats.completed}</strong><p>Completed</p></div>
              </div>
              <div>
                <span className="legend-dot pending" />
                <div><strong>{stats.pending}</strong><p>Pending</p></div>
              </div>
            </div>
          </div>
        </article>

        <article className="card analytics-card">
          <div className="section-heading">
            <div><p className="eyebrow">Trend</p><h3>7-day completions</h3></div>
          </div>
          <div className="bar-chart" aria-label="Completed tasks over the last 7 days">
            {stats.dailyCompletions.map((day) => (
              <div key={day.label} className="bar-group">
                <span className="bar-value">{day.value}</span>
                <div className="bar-track">
                  <div className="bar-fill" style={{ height: `${(day.value / stats.peakCompletions) * 100 || 8}%` }} />
                </div>
                <span className="bar-label">{day.label}</span>
              </div>
            ))}
          </div>
        </article>

        <article className="card notification-card">
          <div className="section-heading">
            <div><p className="eyebrow">Notifications</p><h3>Assigned task alerts</h3></div>
          </div>
          {notifications.length > 0 ? (
            <ul className="notification-list">
              {notifications.slice(0, 6).map((n) => (
                <li key={n.id}>
                  <div>
                    <strong>{n.title}</strong>
                    <small>
                      {n.assigner?.name ? `Assigned by ${n.assigner.name}` : 'Assigned task'}
                      {n.dueDate ? ` · Due ${new Date(n.dueDate).toLocaleDateString()}` : ''}
                    </small>
                  </div>
                  <span className={`status-badge ${n.urgency === 'overdue' ? 'danger' : n.urgency === 'soon' ? 'warning' : 'neutral'}`}>
                    {n.urgency}
                  </span>
                </li>
              ))}
            </ul>
          ) : fallbackAlerts.length > 0 ? (
            <ul className="notification-list">
              {fallbackAlerts.map((task) => (
                <li key={task.id}>
                  <div>
                    <strong>{task.title}</strong>
                    <small>{`Upcoming deadline · Due ${new Date(task.dueDate).toLocaleDateString()}`}</small>
                  </div>
                  <span className="status-badge neutral">upcoming</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted-note">All clear. New assignments and upcoming deadlines will appear here.</p>
          )}
        </article>
      </section>
    </>
  );

  return (
    <>
      <NavBar />
      <main className="page">
        <section className="dash-top">
          <div className="dash-hero-copy">
            <p className="dash-hero-eyebrow">{isManager ? 'Manager Workspace' : 'Member Workspace'}</p>
            <h2 className="dash-hero-title">{isManager ? 'Team Assignment Board' : 'My Weekly Plan'}</h2>
            <p className="dash-hero-subtitle">
              {isManager ? 'Track delegated work, spot delivery risk and monitor team capacity.' : weekLabel}
            </p>
          </div>
          <div className="dash-kpi-strip">
            {isManager ? (
              <>
                <div className="dash-kpi-pill"><strong>{managerOverview.summary.teamMembers}</strong><span>Members</span></div>
                <div className="dash-kpi-pill accent"><strong>{managerOverview.summary.assigned}</strong><span>Assigned</span></div>
                <div className="dash-kpi-pill warn"><strong>{managerOverview.summary.inFlight}</strong><span>In flight</span></div>
                <div className="dash-kpi-pill success"><strong>{managerOverview.summary.completed}</strong><span>Delivered</span></div>
                <div className="dash-kpi-pill danger"><strong>{managerOverview.summary.overdue}</strong><span>At risk</span></div>
              </>
            ) : (
              <>
                <div className="dash-kpi-pill"><strong>{stats.total}</strong><span>Total</span></div>
                <div className="dash-kpi-pill success"><strong>{stats.completed}</strong><span>Done</span></div>
                <div className="dash-kpi-pill warn"><strong>{stats.pending}</strong><span>Pending</span></div>
                <div className="dash-kpi-pill accent"><strong>{stats.completionRate}%</strong><span>Rate</span></div>
                <div className="dash-kpi-pill danger"><strong>{stats.overdue}</strong><span>Overdue</span></div>
              </>
            )}
          </div>
        </section>

        {error && <p className="error">{error}</p>}
        {isManager ? managerView : memberView}
      </main>
    </>
  );
}

export default DashboardPage;
