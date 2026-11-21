// src/routes/AppRoutes.jsx
import { Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from '../components/auth/ProtectedRoute';
import LoginPage from '../pages/auth/LoginPage';
import UnauthorizedPage from '../pages/auth/UnauthorizedPage';
import AgentDashboard from '../pages/agent/AgentDashboard';
import TreasurerDashboard from '../pages/treasurer/TreasurerDashboard';
import AdminDashboard from '../pages/admin/AdminDashboard';
import { ROLES } from '../utils/constants';

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<LoginPage />} />
      <Route path="/unauthorized" element={<UnauthorizedPage />} />

      {/* Agents only */}
      <Route element={<ProtectedRoute allowedRoles={[ROLES.AGENT]} />}>
        <Route path="/agent/dashboard" element={<AgentDashboard />} />
      </Route>

      {/* Treasurer + Admin */}
      <Route element={<ProtectedRoute allowedRoles={[ROLES.TREASURER, ROLES.ADMIN]} />}>
        <Route path="/treasurer/dashboard" element={<TreasurerDashboard />} />
      </Route>

      {/* Admin only */}
      <Route element={<ProtectedRoute allowedRoles={[ROLES.ADMIN]} />}>
        <Route path="/admin/dashboard" element={<AdminDashboard />} />
      </Route>

      {/* Catch-all */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}