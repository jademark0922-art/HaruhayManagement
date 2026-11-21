// src/pages/admin/AdminDashboard.jsx
import { useAuth } from '../../hooks/useAuth';

export default function AdminDashboard() {
  const { signOut } = useAuth();

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h1>Admin Dashboard</h1>
        <button onClick={signOut}>Logout</button>
      </div>
      <div className="dashboard-stub">
        Charts, leaderboard, and danger zone will be built in Phase 5–6.
      </div>
    </div>
  );
}