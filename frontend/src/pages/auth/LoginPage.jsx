// src/pages/auth/LoginPage.jsx
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { ROLE_HOME } from '../../utils/constants';

// Update these paths to match your actual relative path from LoginPage.jsx to frontend/src/assets/images/
import defaultBgImg from '../../assets/images/Bg.jpg';
import defaultLogoImg from '../../assets/images/Logo.png';

function LockIcon() {
  return (
    <svg
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  );
}

function EyeToggleIcon({ visible }) {
  if (visible) {
    return (
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
        <circle cx="12" cy="12" r="3" />
      </svg>
    );
  }

  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3 10c2.2 3.8 5.4 5.7 9 5.7s6.8-1.9 9-5.7" />
      <line x1="6.5" y1="14" x2="5" y2="17" />
      <line x1="12" y1="15.7" x2="12" y2="19" />
      <line x1="17.5" y1="14" x2="19" y2="17" />
    </svg>
  );
}

export default function LoginPage({
  logoSrc = defaultLogoImg,
  backgroundSrc = defaultBgImg,
  taglineLines = ['WHERE DREAMS', 'FIND HOME.'],
}) {
  const { signIn, isAuthenticated, role } = useAuth();
  const navigate = useNavigate();

  const [code, setCode] = useState('');
  const [showCode, setShowCode] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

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
    <div className="hr-login-page">
      <style>{`
        /* Scoped so it no longer leaks box-sizing onto the rest of the app */
        .hr-login-page,
        .hr-login-page *,
        .hr-login-page *::before,
        .hr-login-page *::after {
          box-sizing: border-box;
        }

        .hr-login-page {
          --hr-radius: clamp(12px, 1.5vw, 22px);

          /* 100% (not 100vw) avoids a phantom horizontal scrollbar */
          width: 100%;
          min-height: 100vh;
          min-height: 100dvh;
          display: flex;
          flex-direction: row;
          background-color: #eaf2e6;
          font-family: 'Segoe UI', system-ui, -apple-system, BlinkMacSystemFont, sans-serif;
          overflow-x: hidden;
          -webkit-tap-highlight-color: transparent;
        }

        .hr-hero-panel {
          position: relative;
          flex: 1.35 1 0;
          min-width: 0;
          min-height: 100vh;
          min-height: 100dvh;
          display: flex;
          flex-direction: column;
          justify-content: flex-start;
          padding: clamp(24px, 4vw, 56px) clamp(20px, 4vw, 52px);
          overflow: hidden;
        }

        .hr-hero-bg {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          object-fit: cover;
          object-position: center;
          display: block;
          z-index: 0;
        }

        .hr-hero-overlay {
          position: absolute;
          inset: 0;
          background: linear-gradient(
            180deg,
            rgba(235, 245, 238, 0.32) 0%,
            rgba(255, 255, 255, 0.06) 45%,
            rgba(20, 42, 24, 0.12) 100%
          );
          z-index: 1;
          pointer-events: none;
        }

        .hr-hero-tagline {
          position: relative;
          z-index: 2;
          margin: 0;
          max-width: 100%;
          font-size: clamp(1.75rem, 3.6vw, 3.5rem);
          font-weight: 900;
          line-height: 1.04;
          letter-spacing: -0.025em;
          text-transform: uppercase;
          color: #118249;
          text-shadow: 0 1px 10px rgba(255, 255, 255, 0.45);
          overflow-wrap: anywhere;
        }

        /*
          The form panel overlaps the hero by exactly its corner radius, so the
          rounded corners reveal the hero image instead of the flat page colour
          (which previously showed up as a pale notch).
        */
        .hr-form-panel {
          position: relative;
          z-index: 2;
          flex: 0.9 1 0;
          min-width: 0;
          min-height: 100vh;
          min-height: 100dvh;
          margin-left: calc(var(--hr-radius) * -1);
          background-color: #f6f8f1;
          border-top-left-radius: var(--hr-radius);
          border-bottom-left-radius: var(--hr-radius);
          box-shadow: -8px 0 24px rgba(15, 23, 42, 0.05);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: clamp(24px, 4vw, 48px) clamp(20px, 4vw, 48px);
          padding-left: calc(clamp(20px, 4vw, 48px) + var(--hr-radius));
        }

        .hr-login-card {
          width: 100%;
          /* Was clamp(260px, 24vw, 380px), which squeezed the card on mid-size screens */
          max-width: clamp(280px, 28vw, 380px);
          display: flex;
          flex-direction: column;
          align-items: center;
        }

        .hr-logo-link {
          display: flex;
          align-items: center;
          justify-content: center;
          margin-bottom: clamp(20px, 3vh, 34px);
          width: 100%;
        }

        .hr-logo-img {
          display: block;
          width: clamp(120px, 12vw, 210px);
          max-width: 100%;
          height: auto;
          object-fit: contain;
        }

        .hr-form {
          width: 100%;
          display: flex;
          flex-direction: column;
        }

        .hr-label {
          font-size: clamp(0.88rem, 1.05vw, 1.02rem);
          font-weight: 700;
          color: #118249;
          text-align: center;
          margin-bottom: clamp(8px, 1.2vh, 12px);
        }

        .hr-input-wrapper {
          position: relative;
          display: flex;
          align-items: center;
          width: 100%;
          background-color: #ffffff;
          border: 1px solid #dce2d7;
          border-radius: 7px;
          box-shadow: 0 2px 6px rgba(16, 24, 40, 0.04);
          transition: border-color 0.15s ease, box-shadow 0.15s ease;
          overflow: hidden;
        }

        .hr-input-wrapper:focus-within {
          border-color: #118249;
          box-shadow: 0 0 0 3px rgba(17, 130, 73, 0.14);
        }

        .hr-input-icon-left {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          padding-left: 12px;
          color: #6b7280;
          pointer-events: none;
          flex-shrink: 0;
        }

        .hr-input {
          flex: 1;
          min-width: 0;
          width: 100%;
          border: none;
          outline: none;
          background: transparent;
          padding: clamp(10px, 1.2vh, 13px) 10px;
          font-family: inherit;
          font-size: clamp(0.85rem, 0.95vw, 0.96rem);
          color: #1f2937;
        }

        .hr-input::placeholder {
          color: #9ca3af;
        }

        /* Keep browser autofill from painting a blue/yellow box over the field */
        .hr-input:-webkit-autofill,
        .hr-input:-webkit-autofill:focus {
          -webkit-text-fill-color: #1f2937;
          -webkit-box-shadow: 0 0 0 40px #ffffff inset;
          transition: background-color 9999s ease-out 0s;
        }

        .hr-toggle-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          align-self: stretch;
          background: transparent;
          border: none;
          padding: 0 12px 0 8px;
          color: #6b7280;
          cursor: pointer;
          flex-shrink: 0;
          transition: color 0.15s ease;
        }

        .hr-toggle-btn:hover:not(:disabled) {
          color: #118249;
        }

        .hr-toggle-btn:disabled {
          cursor: not-allowed;
          opacity: 0.6;
        }

        .hr-toggle-btn:focus-visible {
          outline: 2px solid #118249;
          outline-offset: -2px;
          border-radius: 6px;
        }

        .hr-error {
          margin: 8px 0 0;
          font-size: 0.8rem;
          font-weight: 500;
          color: #dc2626;
          text-align: center;
        }

        .hr-submit-btn {
          margin-top: clamp(12px, 1.5vh, 16px);
          width: 100%;
          padding: clamp(10px, 1.2vh, 13px) 16px;
          border: none;
          border-radius: 7px;
          background-color: #118249;
          color: #ffffff;
          font-family: inherit;
          font-size: clamp(0.88rem, 1vw, 0.98rem);
          font-weight: 700;
          cursor: pointer;
          box-shadow: 0 3px 8px rgba(17, 130, 73, 0.22);
          transition: background-color 0.15s ease, transform 0.08s ease;
        }

        .hr-submit-btn:hover:not(:disabled) {
          background-color: #0d693a;
        }

        .hr-submit-btn:active:not(:disabled) {
          transform: translateY(1px);
        }

        .hr-submit-btn:focus-visible {
          outline: 2px solid #0d693a;
          outline-offset: 2px;
        }

        .hr-submit-btn:disabled {
          opacity: 0.65;
          cursor: not-allowed;
        }

        .hr-hint {
          margin: clamp(12px, 1.5vh, 16px) 0 0;
          font-size: clamp(0.74rem, 0.85vw, 0.84rem);
          color: #556258;
          text-align: center;
        }

        .hr-hint-admin {
          font-weight: 700;
          color: #118249;
        }

        @media (max-width: 768px) {
          .hr-login-page {
            --hr-radius: 18px;
            flex-direction: column;
          }

          .hr-hero-panel {
            flex: none;
            width: 100%;
            min-height: 28vh;
            min-height: 28dvh;
            padding: 24px 20px;
            /* extra room so the overlapping form panel never covers the tagline */
            padding-bottom: calc(24px + var(--hr-radius));
          }

          .hr-form-panel {
            flex: 1 1 auto;
            width: 100%;
            min-height: 0;
            /* overlap upward instead of sideways */
            margin-left: 0;
            margin-top: calc(var(--hr-radius) * -1);
            padding: calc(32px + var(--hr-radius)) 20px 32px;
            border-top-left-radius: var(--hr-radius);
            border-top-right-radius: var(--hr-radius);
            border-bottom-left-radius: 0;
            box-shadow: 0 -8px 24px rgba(15, 23, 42, 0.06);
            align-items: flex-start;
          }

          .hr-login-card {
            max-width: min(92vw, 380px);
          }

          /* 16px+ stops iOS Safari from zooming the page when the field is focused */
          .hr-input {
            font-size: 16px;
          }

          .hr-logo-img {
            width: clamp(120px, 38vw, 170px);
          }
        }
      `}</style>

      <section className="hr-hero-panel" aria-label="Haruhay Realty showcase">
        {backgroundSrc && (
          <img
            src={backgroundSrc}
            alt=""
            aria-hidden="true"
            className="hr-hero-bg"
          />
        )}
        <div className="hr-hero-overlay" />

        <h1 className="hr-hero-tagline">
          {taglineLines.map((line, index) => (
            <span key={index}>
              {line}
              {index < taglineLines.length - 1 && <br />}
            </span>
          ))}
        </h1>
      </section>

      <main className="hr-form-panel">
        <div className="hr-login-card">
          <div className="hr-logo-link">
            <img
              src={logoSrc}
              alt="Haruhay Realty"
              className="hr-logo-img"
            />
          </div>

          <form className="hr-form" onSubmit={handleSubmit} noValidate>
            <label className="hr-label" htmlFor="accessCode">
              Access Code
            </label>

            <div className="hr-input-wrapper">
              <span className="hr-input-icon-left">
                <LockIcon />
              </span>

              <input
                id="accessCode"
                className="hr-input"
                type={showCode ? 'text' : 'password'}
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Enter Access Code"
                autoComplete="off"
                autoFocus
                disabled={loading}
                aria-invalid={error ? 'true' : 'false'}
              />

              <button
                type="button"
                className="hr-toggle-btn"
                onClick={() => setShowCode((prev) => !prev)}
                aria-label={showCode ? 'Hide access code' : 'Show access code'}
                disabled={loading}
              >
                <EyeToggleIcon visible={showCode} />
              </button>
            </div>

            {error && (
              <p className="hr-error" role="alert">
                {error}
              </p>
            )}

            <button className="hr-submit-btn" type="submit" disabled={loading}>
              {loading ? 'Verifying…' : 'Sign In'}
            </button>
          </form>

          <p className="hr-hint">
            Don&apos;t have a code? Contact your{' '}
            <span className="hr-hint-admin">Administrator.</span>
          </p>
        </div>
      </main>
    </div>
  );
}