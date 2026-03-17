import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import BrandLogo from '../components/BrandLogo.jsx';
import api from '../services/api.js';

function RegisterPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '',
    email: '',
    cellphoneNumber: '',
    role: 'member',
    password: '',
    confirmPassword: ''
  });
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [warningPopup, setWarningPopup] = useState('');

  const gmailRegex = /^[^\s@]+@gmail\.com$/i;
  const cellphoneRegex = /^0\d{9}$/;

  const handleChange = (event) => {
    setForm((prev) => ({ ...prev, [event.target.name]: event.target.value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setWarningPopup('');

    if (!gmailRegex.test(form.email.trim())) {
      setWarningPopup('Warning: Email must be a valid @gmail.com address.');
      return;
    }

    if (!cellphoneRegex.test(form.cellphoneNumber.trim())) {
      setWarningPopup('Warning: Phone number must be 10 digits and start with 0.');
      return;
    }

    if (form.password !== form.confirmPassword) {
      setWarningPopup('Warning: Password and confirm password must match.');
      return;
    }

    setIsLoading(true);

    try {
      const { data } = await api.post('/api/auth/register', {
        name: form.name,
        email: form.email,
        cellphoneNumber: form.cellphoneNumber,
        role: form.role,
        password: form.password
      });

      if (data.token) {
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));
        navigate(data.user?.role === 'admin' ? '/admin-dashboard' : '/dashboard');
        return;
      }

      setWarningPopup(data.message || 'Registration submitted. Please wait for administrator approval before signing in.');
      setForm({
        name: '',
        email: '',
        cellphoneNumber: '',
        role: 'member',
        password: '',
        confirmPassword: ''
      });
    } catch (err) {
      const message = err.response?.data?.message
        || err.response?.data?.error
        || (err.request ? 'Could not reach the server. Please make sure the backend is running and try again.' : null)
        || err.message
        || 'Registration failed';
      setError(message);
      setWarningPopup(`Warning: ${message}`);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-layout">
        <aside className="card auth-brand-panel">
          <BrandLogo className="auth-brand-logo" subtitle="Secure team productivity platform" />
          <p className="eyebrow">New Workspace</p>
          <h2>Build your control center.</h2>
          <p className="auth-brand-copy">Create an account to manage tasks, monitor progress, and collaborate through a secure productivity platform.</p>
          <ul className="auth-feature-list">
            <li>Personalized task flow</li>
            <li>Secure account protection</li>
            <li>Admin governance tools</li>
          </ul>
          <Link to="/" className="secondary-btn auth-home-link">Back to home</Link>
        </aside>

        <form className="card register-card auth-card" onSubmit={handleSubmit}>
          <p className="eyebrow">Create Account</p>
          <h2>Register and get started</h2>
          <p className="form-subtitle">Use your work details to create a secure profile.</p>

          <label htmlFor="name">Full Name</label>
          <input
            id="name"
            name="name"
            placeholder="Enter your full name"
            value={form.name}
            onChange={handleChange}
            required
          />

          <label htmlFor="email">Email</label>
          <input
            id="email"
            name="email"
            type="email"
            placeholder="name@gmail.com"
            value={form.email}
            onChange={handleChange}
            required
          />

          <label htmlFor="cellphoneNumber">Phone Number</label>
          <input
            id="cellphoneNumber"
            name="cellphoneNumber"
            type="tel"
            placeholder="0XXXXXXXXX"
            value={form.cellphoneNumber}
            onChange={handleChange}
            maxLength={10}
            required
          />

          <label htmlFor="role">Register as</label>
          <select
            id="role"
            name="role"
            value={form.role}
            onChange={handleChange}
          >
            <option value="member">Member</option>
            <option value="manager">Manager</option>
          </select>
          <p className="form-note">Managers can assign work to members. Administrator access is created separately and is not selected here.</p>

          <label htmlFor="password">Password</label>
          <div className="password-field">
            <input
              id="password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              placeholder="Enter your password"
              value={form.password}
              onChange={handleChange}
              required
            />
            <button
              type="button"
              className="toggle-password-btn"
              onClick={() => setShowPassword((prev) => !prev)}
            >
              {showPassword ? 'Hide' : 'Show'}
            </button>
          </div>

          <label htmlFor="confirmPassword">Confirm Password</label>
          <div className="password-field">
            <input
              id="confirmPassword"
              name="confirmPassword"
              type={showConfirmPassword ? 'text' : 'password'}
              placeholder="Confirm your password"
              value={form.confirmPassword}
              onChange={handleChange}
              required
            />
            <button
              type="button"
              className="toggle-password-btn"
              onClick={() => setShowConfirmPassword((prev) => !prev)}
            >
              {showConfirmPassword ? 'Hide' : 'Show'}
            </button>
          </div>

          {error && <p className="error">{error}</p>}
          <button type="submit" disabled={isLoading}>{isLoading ? 'Creating account...' : 'Register'}</button>
          <p className="auth-footnote">Already have an account? <Link to="/login">Login</Link></p>
        </form>
      </section>

      {warningPopup && (
        <div className="warning-popup-overlay" role="alertdialog" aria-modal="true">
          <div className="warning-popup">
            <h3>{warningPopup.startsWith('Warning:') ? 'Input Warning' : 'Registration Submitted'}</h3>
            <p>{warningPopup}</p>
            <button type="button" onClick={() => setWarningPopup('')}>Close</button>
          </div>
        </div>
      )}
    </main>
  );
}

export default RegisterPage;
