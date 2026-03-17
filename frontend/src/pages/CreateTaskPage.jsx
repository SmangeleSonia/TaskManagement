import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import NavBar from '../components/NavBar.jsx';
import api from '../services/api.js';

function CreateTaskPage() {
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setIsSubmitting(true);

    try {
      await api.post('/api/tasks', {
        title,
        description,
        dueDate: dueDate || null
      });
      navigate('/tasks');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not create task');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <NavBar />
      <main className="page">
        <section className="page-header">
          <div>
            <p className="eyebrow">Tasks</p>
            <h2>Create Task</h2>
            <p className="page-subtitle">Create a new task with clear details and a due date.</p>
          </div>
        </section>

        {error && <p className="error">{error}</p>}

        <section className="card">
          <h3>Task details</h3>
          <form className="task-form" onSubmit={handleSubmit}>
            <label htmlFor="title">Title</label>
            <input
              id="title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              required
            />

            <label htmlFor="description">Description</label>
            <textarea
              id="description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              rows={4}
            />

            <label htmlFor="dueDate">Submission due date</label>
            <input
              id="dueDate"
              type="date"
              value={dueDate}
              onChange={(event) => setDueDate(event.target.value)}
            />

            <div className="actions">
              <button type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Creating...' : 'Create Task'}
              </button>
              <button type="button" onClick={() => navigate('/tasks')}>Cancel</button>
            </div>
          </form>
        </section>
      </main>
    </>
  );
}

export default CreateTaskPage;
