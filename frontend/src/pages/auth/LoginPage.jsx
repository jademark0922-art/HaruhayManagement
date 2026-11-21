// src/pages/auth/LoginPage.jsx
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { ROLE_HOME } from '../../utils/constants';

export default function LoginPage() {
  const { signIn, isAuthenticated, role } = useAuth();
  const navigate = useNavigate();

  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // If already logged in (e.g., user hit "/" manually), send them home
  useEffect(() => {
    if (isAuthenticated && role) {
      navigate(ROLE_HOME[role] || '/unauthorized', { replace: true });
    }
  }, [isAuthenticated, role, navigate]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    const trimmed = code.trim();
    if (!trimmed) {
      setError('Please enter your access code.');
      return;
    }

    setLoading(true);
    try {
      const userRole = await signIn(trimmed);
      navigate(ROLE_HOME[userRole] || '/unauthorized', { replace: true });
    } catch (err) {
      setError(err.message || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-brand">
          <h1>Haruhay Realty</h1>
          <p>Property Management System</p>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <label htmlFor="accessCode">Access Code</label>
          <input
            id="accessCode"
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Enter your access code"
            autoComplete="off"
            autoFocus
            disabled={loading}
          />

          {error && <p className="error-message">{error}</p>}

          <button type="submit" disabled={loading}>
            {loading ? 'Verifying…' : 'Sign In'}
          </button>
        </form>

        <p className="login-hint">
          Don't have a code? Contact your administrator.
        </p>
      </div>
    </div>
  );
}