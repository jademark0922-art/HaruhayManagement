// src/routes/AppRoutes.jsx
import { Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from '../components/auth/ProtectedRoute';
import LoginPage from '../pages/auth/LoginPage';
import UnauthorizedPage from '../pages/auth/UnauthorizedPage';
import AgentDashboard from '../pages/agent/AgentDashboard';
import TreasurerLayout from '../components/treasurer/TreasurerLayout';
import TreasurerDashboard from '../pages/treasurer/TreasurerDashboard';
import TreasurerClients from '../pages/treasurer/TreasurerClients';
import TreasurerProperties from '../pages/treasurer/TreasurerProperties';
// Uncomment each page below as we build it:
// import TreasurerSales from '../pages/treasurer/TreasurerSales';
// import TreasurerPayments from '../pages/treasurer/TreasurerPayments';
// import TreasurerDocuments from '../pages/treasurer/TreasurerDocuments';
// import TreasurerStaff from '../pages/treasurer/TreasurerStaff';
// import TreasurerReports from '../pages/treasurer/TreasurerReports';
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
        <Route path="/treasurer" element={<TreasurerLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<TreasurerDashboard />} />
          <Route path="clients" element={<TreasurerClients />} />
          <Route path="properties" element={<TreasurerProperties />} />
          {/* <Route path="sales" element={<TreasurerSales />} /> */}
          {/* <Route path="payments" element={<TreasurerPayments />} /> */}
          {/* <Route path="documents" element={<TreasurerDocuments />} /> */}
          {/* <Route path="staff" element={<TreasurerStaff />} /> */}
          {/* <Route path="reports" element={<TreasurerReports />} /> */}
        </Route>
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