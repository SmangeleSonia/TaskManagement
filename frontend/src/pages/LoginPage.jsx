import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import BrandLogo from '../components/BrandLogo.jsx';
import api from '../services/api.js';
import { setAuthSession } from '../services/authStorage.js';

function LoginPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotMessage, setForgotMessage] = useState('');
  const [forgotError, setForgotError] = useState('');
  const [isForgotOpen, setIsForgotOpen] = useState(false);
  const [isForgotSubmitting, setIsForgotSubmitting] = useState(false);

  const handleChange = (event) => {
    setForm((prev) => ({ ...prev, [event.target.name]: event.target.value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const { data } = await api.post('/api/auth/login', form);
      setAuthSession({ token: data.token, user: data.user, rememberMe });
      navigate(data.user?.role === 'admin' ? '/admin-dashboard' : '/dashboard');
    } catch (err) {
      const retryAfter = Number(err.response?.headers?.['retry-after'] || 0);
      if (err.response?.status === 429 && retryAfter > 0) {
        setError(`Too many attempts. Please try again in ${retryAfter} seconds.`);
      } else {
        setError(err.response?.data?.message || 'Login failed');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const openForgotModal = () => {
    setForgotEmail(form.email || '');
    setForgotMessage('');
    setForgotError('');
    setIsForgotOpen(true);
  };

  const closeForgotModal = () => {
    setIsForgotOpen(false);
    setForgotMessage('');
    setForgotError('');
  };

  const handleForgotPassword = async (event) => {
    event.preventDefault();
    setForgotError('');
    setForgotMessage('');
    setIsForgotSubmitting(true);

    try {
      const { data } = await api.post('/api/auth/forgot-password', {
        email: forgotEmail
      });
      setForgotMessage(data.message || 'If that email exists, password reset instructions have been sent.');
    } catch (err) {
      setForgotError(err.response?.data?.message || 'Could not process password reset request.');
    } finally {
      setIsForgotSubmitting(false);
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-layout">
        <aside className="card auth-brand-panel">
          <BrandLogo className="auth-brand-logo" subtitle="Secure team productivity platform" />
          <h2>Welcome back.</h2>
          <p className="auth-brand-copy">Sign in to continue managing your priorities, team workflows, and daily execution momentum.</p>
          <ul className="auth-feature-list">
            <li>Live dashboard visibility</li>
            <li>Task workflow control</li>
            <li>Secure role-based access</li>
          </ul>
          <Link to="/" className="secondary-btn auth-home-link">Back to home</Link>
        </aside>

        <form className="card auth-card" onSubmit={handleSubmit}>
          <p className="eyebrow">Sign In</p>
          <h2>Access your workspace</h2>

          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" placeholder="name@gmail.com" value={form.email} onChange={handleChange} required />

          <label htmlFor="password">Password</label>
          <input id="password" name="password" type="password" placeholder="Enter password" value={form.password} onChange={handleChange} required />

          <div className="auth-options-row">
            <label className="auth-remember-me" htmlFor="rememberMe">
              <input
                id="rememberMe"
                type="checkbox"
                checked={rememberMe}
                onChange={(event) => setRememberMe(event.target.checked)}
              />
              <span>Remember me</span>
            </label>
            <button type="button" className="auth-link-button" onClick={openForgotModal}>
              Forgot password?
            </button>
          </div>

          {error && <p className="error">{error}</p>}
          <button type="submit" disabled={isLoading}>{isLoading ? 'Signing in...' : 'Login'}</button>
          <p className="auth-footnote">Don&apos;t have an account? <Link to="/register">Create one</Link></p>
        </form>
      </section>

      {isForgotOpen && (
        <div className="confirm-overlay" role="dialog" aria-modal="true">
          <form className="confirm-box forgot-password-modal" onSubmit={handleForgotPassword}>
            <h3>Reset your password</h3>
            <p>Enter your email and we&apos;ll send reset instructions if your account exists.</p>

            <label htmlFor="forgot-email">Email</label>
            <input
              id="forgot-email"
              name="forgotEmail"
              type="email"
              placeholder="name@gmail.com"
              value={forgotEmail}
              onChange={(event) => setForgotEmail(event.target.value)}
              required
            />

            {forgotError && <p className="error">{forgotError}</p>}
            {forgotMessage && <p className="success-message">{forgotMessage}</p>}

            <div className="confirm-actions">
              <button type="button" className="side-btn" onClick={closeForgotModal}>Cancel</button>
              <button type="submit" className="side-btn" disabled={isForgotSubmitting}>
                {isForgotSubmitting ? 'Sending...' : 'Send Reset Link'}
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}

export default LoginPage;
