// src/pages/agent/AgentDashboard.jsx
import { useAuth } from '../../hooks/useAuth';

export default function AgentDashboard() {
  const { signOut } = useAuth();

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h1>Agent Dashboard</h1>
        <button onClick={signOut}>Logout</button>
      </div>
      <div className="dashboard-stub">
        Property catalog will be built in Phase 2.
      </div>
    </div>
  );
}