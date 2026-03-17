import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { clearAuthSession, getStoredUser } from '../services/authStorage.js';
import ThemeToggle from './ThemeToggle.jsx';

function SideControls() {
  const navigate = useNavigate();
  const user = getStoredUser();
  const role = user?.role || 'user';
    const roleLabel = role === 'admin' ? 'Administrator' : role === 'manager' ? 'Manager' : 'Member';

  const [isOpen, setIsOpen] = useState(false);
  const [confirmType, setConfirmType] = useState(null);
  const controlsRef = useRef(null);

  const initials = user?.name
    ? user.name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase()
    : '?';

  const clearSession = () => {
    clearAuthSession();
  };

  const handleConfirm = () => {
    clearSession();
    setConfirmType(null);
    setIsOpen(false);
    navigate('/login');
  };

  useEffect(() => {
    const onClickOutside = (event) => {
      if (!controlsRef.current?.contains(event.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', onClickOutside);
    return () => {
      document.removeEventListener('mousedown', onClickOutside);
    };
  }, []);

  useEffect(() => {
    const onEscape = (event) => {
      if (event.key === 'Escape' && confirmType) {
        setConfirmType(null);
      }
    };

    document.addEventListener('keydown', onEscape);
    return () => {
      document.removeEventListener('keydown', onEscape);
    };
  }, [confirmType]);

  return (
    <aside className="side-controls" ref={controlsRef}>
      <button
        type="button"
        className="account-toggle-btn"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
      >
        <span className="toggle-avatar">{initials}</span>
        <span className="toggle-label">Account</span>
      </button>

      {isOpen && (
        <div className="side-panel">
          <div className="side-avatar">{initials}</div>

          <div className="side-user-info">
            <span className="side-user-name">{user?.name || 'Unknown'}</span>
            <span className="side-user-email">{user?.email || ''}</span>
            <span className={`side-role-badge ${role}`}>
              {roleLabel}
            </span>
          </div>

          <div className="side-divider" />

          <div className="side-actions">
            <ThemeToggle />
            <button type="button" className="side-btn" onClick={() => setConfirmType('switch')}>
              Switch Account
            </button>
            <button type="button" className="side-btn danger-btn" onClick={() => setConfirmType('logout')}>
              Log Out
            </button>
          </div>
        </div>
      )}

      {confirmType && (
        <div className="confirm-overlay" role="dialog" aria-modal="true" onClick={() => setConfirmType(null)}>
          <div className="confirm-box" onClick={(event) => event.stopPropagation()}>
            <h3>{confirmType === 'logout' ? 'Confirm log out' : 'Switch account'}</h3>
            <p>
              {confirmType === 'logout'
                ? 'Are you sure you want to log out?'
                : 'Log out and switch to another account?'}
            </p>
            <div className="confirm-actions">
              <button type="button" className="side-btn" onClick={() => setConfirmType(null)}>
                Cancel
              </button>
              <button type="button" className="side-btn danger-btn" onClick={handleConfirm}>
                {confirmType === 'logout' ? 'Log Out' : 'Switch'}
              </button>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}

export default SideControls;
