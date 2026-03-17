import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import NavBar from '../components/NavBar.jsx';
import api from '../services/api.js';
import { getStoredUser } from '../services/authStorage.js';

function TasksPage() {
  const [tasks, setTasks] = useState([]);
  const [reminders, setReminders] = useState({ overdue: [], upcoming: [] });
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [editingTaskId, setEditingTaskId] = useState(null);
  const [selectedCalendarDate, setSelectedCalendarDate] = useState('');
  const [error, setError] = useState('');
  const [members, setMembers] = useState([]);
  const [assignedUserId, setAssignedUserId] = useState('');
  const [assignedTitle, setAssignedTitle] = useState('');
  const [assignedDescription, setAssignedDescription] = useState('');
  const [assignedDueDate, setAssignedDueDate] = useState('');

  const user = getStoredUser();
  const isAdmin = user?.role === 'admin';
  const isManager = user?.role === 'manager';
  const isManagement = isAdmin || isManager;

  const fetchTasks = async () => {
    try {
      const [tasksResponse, remindersResponse] = await Promise.all([
        api.get('/api/tasks'),
        api.get('/api/tasks/reminders')
      ]);
      setTasks(tasksResponse.data);
      setReminders(remindersResponse.data);

      if (isManagement) {
        const { data: usersData } = await api.get('/api/tasks/assignable-members');
        setMembers(usersData);
      } else {
        setMembers([]);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load tasks');
    }
  };

  useEffect(() => {
    fetchTasks();
  }, []);

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setDueDate('');
    setEditingTaskId(null);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    try {
      if (editingTaskId) {
        await api.put(`/api/tasks/${editingTaskId}`, { title, description, dueDate: dueDate || null });
      } else {
        await api.post('/api/tasks', { title, description, dueDate: dueDate || null });
      }

      resetForm();
      await fetchTasks();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save task');
    }
  };

  const handleEdit = (task) => {
    setEditingTaskId(task.id);
    setTitle(task.title);
    setDescription(task.description || '');
    setDueDate(task.dueDate || '');
  };

  const handleDelete = async (id) => {
    setError('');

    try {
      await api.delete(`/api/tasks/${id}`);
      await fetchTasks();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not delete task');
    }
  };

  const handleToggleStatus = async (task) => {
    setError('');

    try {
      const newStatus = task.status === 'Completed' ? 'Pending' : 'Completed';
      await api.put(`/api/tasks/${task.id}`, { status: newStatus });
      await fetchTasks();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update task status');
    }
  };

  const tasksForSelectedDate = selectedCalendarDate
    ? tasks.filter((task) => task.dueDate === selectedCalendarDate)
    : [];

  const handleAssignTask = async (event) => {
    event.preventDefault();
    setError('');

    try {
      await api.post('/api/tasks/assign', {
        userId: Number(assignedUserId),
        title: assignedTitle,
        description: assignedDescription,
        dueDate: assignedDueDate || null
      });

      setAssignedUserId('');
      setAssignedTitle('');
      setAssignedDescription('');
      setAssignedDueDate('');
      await fetchTasks();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not assign task');
    }
  };

  return (
    <>
      <NavBar />
      <main className="page">
        <section className="page-header">
          <div>
            <p className="eyebrow">Operations</p>
            <h2>Task Operations Center</h2>
            <p className="page-subtitle">Plan, assign, track, and complete work with clear ownership, deadlines, and execution visibility.</p>
            <div className="hero-actions">
              <Link to="/tasks/create" className="cta-btn">Create Task</Link>
            </div>
          </div>
        </section>

        {error && <p className="error">{error}</p>}

        <section className="workspace-grid">
        <section className="card">
          <h3>{editingTaskId ? 'Edit Task' : 'Create Task'}</h3>
          <form className="task-form" onSubmit={handleSubmit}>
            <label htmlFor="title">Title</label>
            <input id="title" value={title} onChange={(event) => setTitle(event.target.value)} required />

            <label htmlFor="description">Description</label>
            <textarea id="description" value={description} onChange={(event) => setDescription(event.target.value)} rows={4} />

            <label htmlFor="dueDate">Submission due date</label>
            <input id="dueDate" type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} />

            <div className="actions">
              <button type="submit">{editingTaskId ? 'Update Task' : 'Add Task'}</button>
              {editingTaskId && <button type="button" onClick={resetForm}>Cancel</button>}
            </div>
          </form>
        </section>

        <section className="card">
          <h3>Task List</h3>
          {tasks.length === 0 ? (
            <p>No tasks available.</p>
          ) : (
            <ul className="task-list">
              {tasks.map((task) => (
                <li key={task.id}>
                  <div>
                    <h4>{task.title}</h4>
                    <p>{task.description || 'No description'}</p>
                    <small>
                      Status: {task.status}
                      {task.dueDate ? ` • Due: ${new Date(task.dueDate).toLocaleDateString()}` : ' • Due: Not set'}
                      {task.assigner?.name ? ` • Assigned by: ${task.assigner.name}` : ''}
                    </small>
                  </div>
                  <div className="actions">
                    <button type="button" onClick={() => handleToggleStatus(task)}>
                      {task.status === 'Completed' ? 'Mark Pending' : 'Mark Completed'}
                    </button>
                    <button type="button" onClick={() => handleEdit(task)}>Edit</button>
                    <button type="button" onClick={() => handleDelete(task.id)}>Delete</button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
        </section>

        {isManagement && (
          <section className="card task-admin-assignment">
            <p className="eyebrow">Management Assignment</p>
            <h3>Assign tasks to members</h3>
            <form className="task-form" onSubmit={handleAssignTask}>
              <label htmlFor="assigned-user">Member</label>
              <select
                id="assigned-user"
                value={assignedUserId}
                onChange={(event) => setAssignedUserId(event.target.value)}
                required
              >
                <option value="">Select member</option>
                {members.map((member) => (
                  <option key={member.id} value={member.id}>{member.name} ({member.email})</option>
                ))}
              </select>

              <label htmlFor="assigned-title">Task title</label>
              <input
                id="assigned-title"
                value={assignedTitle}
                onChange={(event) => setAssignedTitle(event.target.value)}
                placeholder="Define the expected deliverable"
                required
              />

              <label htmlFor="assigned-description">Description</label>
              <textarea
                id="assigned-description"
                value={assignedDescription}
                onChange={(event) => setAssignedDescription(event.target.value)}
                placeholder="Add guidance and standards for the member"
                rows={3}
              />

              <label htmlFor="assigned-due-date">Submission due date</label>
              <input
                id="assigned-due-date"
                type="date"
                value={assignedDueDate}
                onChange={(event) => setAssignedDueDate(event.target.value)}
              />

              <div className="actions">
                <button type="submit">Assign Task</button>
              </div>
            </form>
          </section>
        )}

        <section className="workspace-grid reminder-layout">
          <section className="card">
            <h3>Ethical Reminder Center</h3>
            <p className="form-subtitle">Reminders focus on clarity and accountability so deadlines are visible without pressure.</p>
            <div className="reminder-columns">
              <div>
                <h4>Overdue</h4>
                {reminders.overdue.length === 0 ? (
                  <p>No overdue submissions. Great job.</p>
                ) : (
                  <ul className="reminder-list">
                    {reminders.overdue.map((task) => (
                      <li key={task.id}>
                        <strong>{task.title}</strong>
                        <small>Due {new Date(task.dueDate).toLocaleDateString()}</small>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div>
                <h4>Upcoming (7 days)</h4>
                {reminders.upcoming.length === 0 ? (
                  <p>No upcoming submissions this week.</p>
                ) : (
                  <ul className="reminder-list">
                    {reminders.upcoming.map((task) => (
                      <li key={task.id}>
                        <strong>{task.title}</strong>
                        <small>Due {new Date(task.dueDate).toLocaleDateString()}</small>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </section>

          <section className="card">
            <h3>Submission Calendar</h3>
            <label htmlFor="calendar-date">Select date</label>
            <input
              id="calendar-date"
              type="date"
              value={selectedCalendarDate}
              onChange={(event) => setSelectedCalendarDate(event.target.value)}
            />

            {!selectedCalendarDate ? (
              <p>Select a date to view submissions due on that day.</p>
            ) : tasksForSelectedDate.length === 0 ? (
              <p>No tasks due on {new Date(selectedCalendarDate).toLocaleDateString()}.</p>
            ) : (
              <ul className="task-list">
                {tasksForSelectedDate.map((task) => (
                  <li key={task.id}>
                    <div>
                      <h4>{task.title}</h4>
                      <p>{task.description || 'No description'}</p>
                      <small>Status: {task.status}</small>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </section>
      </main>
    </>
  );
}

export default TasksPage;
