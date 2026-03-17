import { Navigate, Route, Routes } from 'react-router-dom';
import AdminRoute from './components/AdminRoute.jsx';
import DashboardRoute from './components/DashboardRoute.jsx';
import Footer from './components/Footer.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import AdminDashboardPage from './pages/AdminDashboardPage.jsx';
import AdminPage from './pages/AdminPage.jsx';
import CreateTaskPage from './pages/CreateTaskPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import HomePage from './pages/HomePage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import TasksPage from './pages/TasksPage.jsx';

function App() {
  return (
    <>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route
          path="/dashboard"
          element={(
            <DashboardRoute>
              <DashboardPage />
            </DashboardRoute>
          )}
        />
        <Route
          path="/tasks"
          element={(
            <ProtectedRoute>
              <TasksPage />
            </ProtectedRoute>
          )}
        />
        <Route
          path="/tasks/create"
          element={(
            <ProtectedRoute>
              <CreateTaskPage />
            </ProtectedRoute>
          )}
        />
        <Route
          path="/admin-dashboard"
          element={(
            <AdminRoute>
              <AdminDashboardPage />
            </AdminRoute>
          )}
        />
        <Route
          path="/admin"
          element={(
            <AdminRoute>
              <AdminPage />
            </AdminRoute>
          )}
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Footer />
    </>
  );
}

export default App;
