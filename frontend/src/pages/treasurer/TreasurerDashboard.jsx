// src/pages/treasurer/TreasurerDashboard.jsx
import { useAuth } from '../../hooks/useAuth';

export default function TreasurerDashboard() {
  const { signOut } = useAuth();

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h1>Treasurer Dashboard</h1>
        <button onClick={signOut}>Logout</button>
      </div>
      <div className="dashboard-stub">
        Sales, payments, expenses, and ledger will be built in Phase 3.
      </div>
    </div>
  );
}