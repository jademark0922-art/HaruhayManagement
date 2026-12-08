// src/pages/auth/UnauthorizedPage.jsx
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { ROLE_HOME } from '../../utils/constants';

export default function UnauthorizedPage() {
  const { role } = useAuth();
  const home = role ? ROLE_HOME[role] : '/';

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-brand">
          <h1>Access Denied</h1>
          <p>You don't have permission to view this page.</p>
        </div>
        <Link to={home} className="btn-primary">Go to my dashboard</Link>
      </div>
    </div>
  );
}