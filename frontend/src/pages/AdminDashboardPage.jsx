import { useEffect, useMemo, useState } from 'react';
import NavBar from '../components/NavBar.jsx';
import api from '../services/api.js';

function getDailyTaskCreation(tasks) {
  const dayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const today = new Date();

  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(today);
    date.setDate(today.getDate() - (6 - index));

    const value = tasks.filter((task) => {
      const sourceDate = task.createdAt || task.updatedAt;
      if (!sourceDate) return false;
      return new Date(sourceDate).toDateString() === date.toDateString();
    }).length;

    return {
      label: dayLabels[date.getDay()],
      value
    };
  });
}

function AdminDashboardPage() {
  const [activity, setActivity] = useState(null);
  const [users, setUsers] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [activityResponse, usersResponse, tasksResponse] = await Promise.all([
          api.get('/api/admin/activity'),
          api.get('/api/admin/users'),
          api.get('/api/admin/tasks')
        ]);

        setActivity(activityResponse.data);
        setUsers(usersResponse.data);
        setTasks(tasksResponse.data);
        setError('');
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load admin dashboard');
      }
    };

    fetchData();
  }, []);

  const insights = useMemo(() => {
    const activeUsers = users.filter((user) => user.isActive).length;
    const admins = users.filter((user) => user.role === 'admin').length;
    const managers = users.filter((user) => user.role === 'manager').length;
    const members = users.filter((user) => user.role === 'member').length;
    const completionRate = activity?.totalTasks
      ? Math.round((activity.completedTasks / activity.totalTasks) * 100)
      : 0;

    const dailyCreated = getDailyTaskCreation(tasks);
    const peakCreated = Math.max(...dailyCreated.map((day) => day.value), 1);

    return {
      activeUsers,
      admins,
      managers,
      members,
      completionRate,
      dailyCreated,
      peakCreated
    };
  }, [users, tasks, activity]);

  return (
    <>
      <NavBar />
      <main className="page">
        <section className="page-header">
          <div>
            <p className="eyebrow">Admin Dashboard</p>
            <h2>System performance overview</h2>
            <p className="page-subtitle">Professional analytics for platform health, user activity, and execution progress.</p>
          </div>
        </section>

        {error && <p className="error">{error}</p>}

        <section className="stats-grid">
          <article className="card metric-card">
            <span className="metric-label">Total Users</span>
            <strong>{activity?.totalUsers ?? users.length}</strong>
            <p>All registered accounts across the platform.</p>
          </article>
          <article className="card metric-card">
            <span className="metric-label">Active Users</span>
            <strong>{activity?.activeUsers ?? insights.activeUsers}</strong>
            <p>Members currently active and allowed access.</p>
          </article>
          <article className="card metric-card">
            <span className="metric-label">Total Tasks</span>
            <strong>{activity?.totalTasks ?? tasks.length}</strong>
            <p>Tasks created in the full organization workspace.</p>
          </article>
          <article className="card metric-card accent-card">
            <span className="metric-label">Completion Rate</span>
            <strong>{insights.completionRate}%</strong>
            <p>Completed tasks as a proportion of all tasks.</p>
          </article>
        </section>

        <section className="dashboard-grid professional-dashboard-grid">
          <article className="card analytics-card">
            <div className="section-heading">
              <div>
                <p className="eyebrow">User Distribution</p>
                <h3>Roles and access</h3>
              </div>
            </div>
            <ul className="notification-list">
              <li>
                <div>
                  <strong>Administrators</strong>
                  <small>Users with governance privileges</small>
                </div>
                <span className="status-badge warning">{insights.admins}</span>
              </li>
              <li>
                <div>
                  <strong>Managers</strong>
                  <small>Users who coordinate work and assign tasks</small>
                </div>
                <span className="status-badge accent">{insights.managers}</span>
              </li>
              <li>
                <div>
                  <strong>Members</strong>
                  <small>Standard users with personal workspace access</small>
                </div>
                <span className="status-badge neutral">{insights.members}</span>
              </li>
              <li>
                <div>
                  <strong>Inactive Accounts</strong>
                  <small>Accounts currently disabled</small>
                </div>
                <span className="status-badge danger">{Math.max((users.length - insights.activeUsers), 0)}</span>
              </li>
            </ul>
          </article>

          <article className="card analytics-card">
            <div className="section-heading">
              <div>
                <p className="eyebrow">Task Trend</p>
                <h3>7-day creation graph</h3>
              </div>
            </div>

            <div className="bar-chart" aria-label="System task creation over the last seven days">
              {insights.dailyCreated.map((day) => (
                <div key={day.label} className="bar-group">
                  <span className="bar-value">{day.value}</span>
                  <div className="bar-track">
                    <div
                      className="bar-fill"
                      style={{ height: `${(day.value / insights.peakCreated) * 100 || 8}%` }}
                    />
                  </div>
                  <span className="bar-label">{day.label}</span>
                </div>
              ))}
            </div>
          </article>
        </section>
      </main>
    </>
  );
}

export default AdminDashboardPage;
