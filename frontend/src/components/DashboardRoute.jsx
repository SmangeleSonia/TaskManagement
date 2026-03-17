import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import api from '../services/api.js';
import { clearAuthSession, getToken, setStoredUser } from '../services/authStorage.js';

function DashboardRoute({ children }) {
  const token = getToken();
  const [isCheckingRole, setIsCheckingRole] = useState(true);
  const [role, setRole] = useState(null);

  useEffect(() => {
    if (!token) {
      setIsCheckingRole(false);
      setRole(null);
      return;
    }

    let isMounted = true;

    const syncUserRole = async () => {
      try {
        const { data } = await api.get('/api/auth/me');
        setStoredUser(data);
        if (isMounted) {
          setRole(data.role);
        }
      } catch {
        clearAuthSession();
        if (isMounted) {
          setRole(null);
        }
      } finally {
        if (isMounted) {
          setIsCheckingRole(false);
        }
      }
    };

    syncUserRole();

    return () => {
      isMounted = false;
    };
  }, [token]);

  if (isCheckingRole) {
    return null;
  }

  if (!role) {
    return <Navigate to="/login" replace />;
  }

  if (role === 'admin') {
    return <Navigate to="/admin-dashboard" replace />;
  }

  return children;
}

export default DashboardRoute;
