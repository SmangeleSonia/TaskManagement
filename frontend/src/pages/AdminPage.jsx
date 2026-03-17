import { useEffect, useMemo, useState } from 'react';
import NavBar from '../components/NavBar.jsx';
import api from '../services/api.js';

function AdminPage() {
  const [users, setUsers] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [error, setError] = useState('');
  const [userQuery, setUserQuery] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('all');
  const [userApprovalFilter, setUserApprovalFilter] = useState('all');
  const [userStatusFilter, setUserStatusFilter] = useState('all');
  const [taskQuery, setTaskQuery] = useState('');
  const [taskStatusFilter, setTaskStatusFilter] = useState('all');

  const fetchData = async () => {
    const [usersResult, tasksResult] = await Promise.allSettled([
      api.get('/api/admin/users'),
      api.get('/api/admin/tasks')
    ]);

    let message = '';

    if (usersResult.status === 'fulfilled') {
      setUsers(usersResult.value.data);
    } else {
      setUsers([]);
      message = usersResult.reason?.response?.data?.message || 'Failed to fetch users';
    }

    if (tasksResult.status === 'fulfilled') {
      setTasks(tasksResult.value.data);
    } else {
      setTasks([]);
      message = tasksResult.reason?.response?.data?.message || 'Failed to fetch all tasks';
    }

    setError(message);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleRoleChange = async (userId, role) => {
    try {
      await api.put(`/api/admin/users/${userId}/role`, { role });
      await fetchData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update role');
    }
  };

  const handleStatusToggle = async (userId, isActive) => {
    try {
      await api.put(`/api/admin/users/${userId}/status`, { isActive: !isActive });
      await fetchData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update user status');
    }
  };

  const handleApprovalChange = async (userId, approvalStatus) => {
    try {
      await api.put(`/api/admin/users/${userId}/approval`, { approvalStatus });
      await fetchData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update approval status');
    }
  };

  const handleDeleteUser = async (userId) => {
    try {
      await api.delete(`/api/admin/users/${userId}`);
      await fetchData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete user');
    }
  };

  const handleDeleteTask = async (taskId) => {
    try {
      await api.delete(`/api/admin/tasks/${taskId}`);
      await fetchData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete task');
    }
  };

  const filteredUsers = useMemo(() => {
    return users.filter((user) => {
      const matchesQuery = `${user.name} ${user.email}`.toLowerCase().includes(userQuery.toLowerCase());
      const matchesRole = userRoleFilter === 'all' || user.role === userRoleFilter;
      const matchesApproval = userApprovalFilter === 'all' || user.approvalStatus === userApprovalFilter;
      const matchesStatus = userStatusFilter === 'all'
        || (userStatusFilter === 'active' && user.isActive)
        || (userStatusFilter === 'inactive' && !user.isActive);

      return matchesQuery && matchesRole && matchesApproval && matchesStatus;
    });
  }, [users, userQuery, userRoleFilter, userApprovalFilter, userStatusFilter]);

  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      const matchesQuery = `${task.title} ${task.description || ''} ${task.owner?.name || ''} ${task.owner?.email || ''}`
        .toLowerCase()
        .includes(taskQuery.toLowerCase());
      const matchesStatus = taskStatusFilter === 'all' || task.status === taskStatusFilter;

      return matchesQuery && matchesStatus;
    });
  }, [tasks, taskQuery, taskStatusFilter]);

  const adminStats = useMemo(() => {
    const activeUsers = users.filter((user) => user.isActive).length;
    const admins = users.filter((user) => user.role === 'admin').length;
    const managers = users.filter((user) => user.role === 'manager').length;
    const members = users.filter((user) => user.role === 'member').length;
    const pendingApprovals = users.filter((user) => user.approvalStatus === 'pending').length;
    const completedTasks = tasks.filter((task) => task.status === 'Completed').length;
    const pendingTasks = tasks.filter((task) => task.status === 'Pending').length;
    return {
      totalUsers: users.length,
      activeUsers,
      admins,
      managers,
      members,
      pendingApprovals,
      totalTasks: tasks.length,
      completedTasks,
      pendingTasks
    };
  }, [users, tasks]);

  return (
    <>
      <NavBar />
      <main className="page page-full-width">
        <section className="page-header">
          <div>
            <p className="eyebrow">Admin</p>
            <h2>Admin management panel</h2>
            <p className="page-subtitle">Manage users and moderate tasks independently from the analytics dashboard.</p>
          </div>
        </section>
        {error && <p className="error">{error}</p>}

        <section className="admin-metrics-grid">
          <article className="card metric-card">
            <span className="metric-label">Users</span>
            <strong>{adminStats.totalUsers}</strong>
            <p>{adminStats.activeUsers} active</p>
          </article>
          <article className="card metric-card">
            <span className="metric-label">Roles</span>
            <strong>{adminStats.admins} / {adminStats.managers} / {adminStats.members}</strong>
            <p>Admins, managers, members</p>
          </article>
          <article className="card metric-card">
            <span className="metric-label">Tasks</span>
            <strong>{adminStats.totalTasks}</strong>
            <p>{adminStats.pendingTasks} pending</p>
          </article>
          <article className="card metric-card accent-card">
            <span className="metric-label">Approvals</span>
            <strong>{adminStats.pendingApprovals}</strong>
            <p>Accounts waiting for review</p>
          </article>
        </section>

        <section className="workspace-grid admin-grid">
          <section className="card admin-surface">
            <div className="admin-card-header">
              <div>
                <p className="eyebrow">Users</p>
                <h3>User management</h3>
                <p className="admin-card-subtitle">Search, authorize, and govern member access from one panel.</p>
              </div>
              <span className="dashboard-pill">{filteredUsers.length} records</span>
            </div>

            <div className="admin-filters">
              <input
                placeholder="Search name or email"
                value={userQuery}
                onChange={(event) => setUserQuery(event.target.value)}
              />
              <select value={userRoleFilter} onChange={(event) => setUserRoleFilter(event.target.value)}>
                <option value="all">All roles</option>
                <option value="admin">Admin</option>
                <option value="manager">Manager</option>
                <option value="member">Member</option>
              </select>
              <select value={userApprovalFilter} onChange={(event) => setUserApprovalFilter(event.target.value)}>
                <option value="all">All approvals</option>
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="declined">Declined</option>
              </select>
              <select value={userStatusFilter} onChange={(event) => setUserStatusFilter(event.target.value)}>
                <option value="all">All status</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>

            {filteredUsers.length === 0 ? (
              <p>No users found for current filters.</p>
            ) : (
              <div className="admin-table-wrap">
                <div className="admin-table admin-table-users">
                  <div className="admin-row admin-row-head">
                    <span>User</span>
                    <span>Role</span>
                    <span>Approval</span>
                    <span>Status</span>
                    <span>Actions</span>
                  </div>
                  {filteredUsers.map((user) => (
                    <div key={user.id} className="admin-row">
                      <span>
                        <strong>{user.name}</strong>
                        <small>{user.email}</small>
                      </span>
                      <span>
                        <span className={`status-badge ${user.role === 'admin' ? 'warning' : user.role === 'manager' ? 'accent' : 'neutral'}`}>{user.role}</span>
                      </span>
                      <span>
                        <span className={`status-badge ${user.approvalStatus === 'approved' ? 'success' : user.approvalStatus === 'declined' ? 'danger' : 'warning'}`}>{user.approvalStatus}</span>
                      </span>
                      <span>
                        <span className={`status-badge ${user.isActive ? 'success' : 'danger'}`}>
                          {user.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </span>
                      <span className="actions compact-actions">
                        <select value={user.role} onChange={(event) => handleRoleChange(user.id, event.target.value)}>
                          <option value="member">Member</option>
                          <option value="manager">Manager</option>
                          <option value="admin">Admin</option>
                        </select>
                        {user.role !== 'admin' && (
                          <>
                            <button type="button" onClick={() => handleApprovalChange(user.id, 'approved')} disabled={user.approvalStatus === 'approved'}>
                              Approve
                            </button>
                            <button type="button" onClick={() => handleApprovalChange(user.id, 'declined')} disabled={user.approvalStatus === 'declined'}>
                              Decline
                            </button>
                          </>
                        )}
                        <button type="button" onClick={() => handleStatusToggle(user.id, user.isActive)}>
                          {user.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                        <button type="button" className="danger-btn" onClick={() => handleDeleteUser(user.id)}>
                          Delete
                        </button>
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          <section className="card admin-surface">
            <div className="admin-card-header">
              <div>
                <p className="eyebrow">Moderation</p>
                <h3>Task governance</h3>
                <p className="admin-card-subtitle">Monitor task ownership, deadlines, and remove invalid workload entries.</p>
              </div>
              <span className="dashboard-pill">{filteredTasks.length} records</span>
            </div>

            <div className="admin-filters">
              <input
                placeholder="Search task, owner, or description"
                value={taskQuery}
                onChange={(event) => setTaskQuery(event.target.value)}
              />
              <select value={taskStatusFilter} onChange={(event) => setTaskStatusFilter(event.target.value)}>
                <option value="all">All statuses</option>
                <option value="Pending">Pending</option>
                <option value="Completed">Completed</option>
              </select>
            </div>

            {filteredTasks.length === 0 ? (
              <p>No tasks found for current filters.</p>
            ) : (
              <div className="admin-table-wrap">
                <div className="admin-table admin-table-tasks">
                  <div className="admin-row admin-row-head">
                    <span>Task</span>
                    <span>Owner</span>
                    <span>Due</span>
                    <span>Status</span>
                    <span>Action</span>
                  </div>
                  {filteredTasks.map((task) => (
                    <div key={task.id} className="admin-row">
                      <span>
                        <strong>{task.title}</strong>
                        <small>{task.description || 'No description'}</small>
                      </span>
                      <span>
                        <strong>{task.owner?.name || 'Unknown'}</strong>
                        <small>{task.owner?.email || 'no-email'}</small>
                      </span>
                      <span>
                        <strong>{task.dueDate ? new Date(task.dueDate).toLocaleDateString() : 'Not set'}</strong>
                        <small>{task.assigner?.name ? `Assigned by ${task.assigner.name}` : 'Self-assigned'}</small>
                      </span>
                      <span>
                        <span className={`status-badge ${task.status === 'Completed' ? 'success' : 'neutral'}`}>{task.status}</span>
                      </span>
                      <span className="actions compact-actions">
                        <button type="button" className="danger-btn" onClick={() => handleDeleteTask(task.id)}>
                          Remove
                        </button>
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        </section>
      </main>
    </>
  );
}

export default AdminPage;
