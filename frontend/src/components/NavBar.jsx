import { useEffect, useMemo, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import api from '../services/api.js';
import { getStoredUser } from '../services/authStorage.js';
import BrandLogo from './BrandLogo.jsx';
import SideControls from './SideControls.jsx';

const TASK_NOTIFICATIONS_SEEN_KEY = 'taskNotificationsSeenAt';

function getSeenTimestamp() {
  return Number(localStorage.getItem(TASK_NOTIFICATIONS_SEEN_KEY) || 0);
}

function markNotificationsSeen() {
  localStorage.setItem(TASK_NOTIFICATIONS_SEEN_KEY, String(Date.now()));
}

function NavBar() {
  const location = useLocation();
  const user = useMemo(() => getStoredUser(), []);
  const [assignedNotificationCount, setAssignedNotificationCount] = useState(0);
  const isAdmin = user?.role === 'admin';
  const dashboardLabel = user?.role === 'manager' ? 'Manager Dashboard' : 'My Dashboard';

  useEffect(() => {
    let isMounted = true;

    const loadNotifications = async () => {
      try {
        const { data } = await api.get('/api/tasks/notifications');
        if (isMounted) {
          const seenAt = getSeenTimestamp();
          const unreadCount = (data.notifications || []).filter((notification) => {
            const createdAt = new Date(notification.createdAt).getTime();
            return Number.isFinite(createdAt) && createdAt > seenAt;
          }).length;

          setAssignedNotificationCount(unreadCount);
        }
      } catch {
        if (isMounted) {
          setAssignedNotificationCount(0);
        }
      }
    };

    loadNotifications();
    const interval = setInterval(loadNotifications, 45000);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    if (location.pathname === '/tasks') {
      markNotificationsSeen();
      setAssignedNotificationCount(0);
    }
  }, [location.pathname]);

  const renderTasksLink = () => (
    <NavLink
      to="/tasks"
      className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
      onClick={markNotificationsSeen}
    >
      Tasks
      {assignedNotificationCount > 0 && (
        <span className="nav-notification-badge" aria-label={`${assignedNotificationCount} task notifications`}>
          {assignedNotificationCount > 99 ? '99+' : assignedNotificationCount}
        </span>
      )}
    </NavLink>
  );

  return (
    <header className="navbar">
      <div className="navbar-brand">
        <BrandLogo subtitle="Workspace control center" compact />
      </div>
      <nav className="navbar-links">
        {isAdmin ? (
          <>
            <NavLink to="/admin-dashboard" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
              Admin Dashboard
            </NavLink>
            {renderTasksLink()}
            <NavLink to="/admin" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
              Admin Panel
            </NavLink>
          </>
        ) : (
          <>
            <NavLink to="/dashboard" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
              {dashboardLabel}
            </NavLink>
            {renderTasksLink()}
          </>
        )}
        <SideControls />
      </nav>
    </header>
  );
}

export default NavBar;
