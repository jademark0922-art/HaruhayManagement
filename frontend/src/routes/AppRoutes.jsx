// src/routes/AppRoutes.jsx
import { Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from '../components/auth/ProtectedRoute';
import LoginPage from '../pages/auth/LoginPage';
import UnauthorizedPage from '../pages/auth/UnauthorizedPage';
import AgentLayout from '../components/layout/AgentLayout';
import PropertyListings from '../pages/agent/PropertyListings';
import AssignedProperties from '../pages/agent/AssignedProperties';
import AssignedClients from '../pages/agent/AssignedClients';
import TreasurerLayout from '../components/layout/TreasurerLayout';
import TreasurerDashboard from '../pages/personel/treasurer/TreasurerDashboard';
import ClientsAgents from '../pages/personel/ClientsAgents';
import Properties from '../pages/personel/Properties';
import Sales from '../pages/personel/Sales';
import Payments from '../pages/personel/Payments';
import Documents from '../pages/personel/Documents';
import Staff from '../pages/personel/Staff';
import Reports from '../pages/personel/Reports';
import AdminLayout from '../components/layout/AdminLayout';
import AdminDashboardPage from '../pages/personel/admin/AdminDashboard';
import Summary from '../pages/personel/admin/Summary';
import AuditLogs from '../pages/personel/admin/AuditLogs';
import ArchivedData from '../pages/personel/admin/ArchivedData';
import DangerZone from '../pages/personel/admin/DangerZone';
import { ROLES } from '../utils/constants';

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<LoginPage />} />
      <Route path="/unauthorized" element={<UnauthorizedPage />} />

      {/* Agents only */}
      <Route element={<ProtectedRoute allowedRoles={[ROLES.AGENT]} />}>
        <Route path="/agent" element={<AgentLayout />}>
          <Route index element={<Navigate to="listings" replace />} />
          <Route path="listings" element={<PropertyListings />} />
          <Route path="assigned-properties" element={<AssignedProperties />} />
          <Route path="assigned-clients" element={<AssignedClients />} />
          <Route path="assigned" element={<Navigate to="assigned-properties" replace />} />
        </Route>
      </Route>

      {/* Treasurer + Admin */}
      <Route element={<ProtectedRoute allowedRoles={[ROLES.TREASURER, ROLES.ADMIN]} />}>
        <Route path="/treasurer" element={<TreasurerLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<TreasurerDashboard />} />
          <Route path="clients" element={<ClientsAgents />} />
          <Route path="properties" element={<Properties />} />
          <Route path="sales" element={<Sales />} />
          <Route path="payments" element={<Payments />} />
          <Route path="documents" element={<Documents />} />
          <Route path="staff" element={<Staff />} />
          <Route path="reports" element={<Reports />} />
        </Route>
      </Route>

      {/* Admin only */}
      <Route element={<ProtectedRoute allowedRoles={[ROLES.ADMIN]} />}>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<AdminDashboardPage />} />
          <Route path="clients" element={<ClientsAgents />} />
          <Route path="documents" element={<Documents />} />
          <Route path="payments" element={<Payments />} />
          <Route path="properties" element={<Properties />} />
          <Route path="sales" element={<Sales />} />
          <Route path="staff" element={<Staff />} />
          <Route path="summary" element={<Summary />} />
          <Route path="reports" element={<Reports />} />
          <Route path="audit-logs" element={<AuditLogs />} />
          <Route path="archived-data" element={<ArchivedData />} />
          <Route path="danger-zone" element={<DangerZone />} />
        </Route>
      </Route>

      {/* Catch-all */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}