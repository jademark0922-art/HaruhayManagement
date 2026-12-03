// src/pages/auth/LoginPage.jsx
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { ROLE_HOME } from '../../utils/constants';

// Update these paths to match your actual relative path from LoginPage.jsx to frontend/src/assets/images/
import defaultBgImg from '../../assets/images/Bg.jpg';
import defaultLogoImg from '../../assets/images/Logo.png';

const CONTACT_HINT = '11 digits, e.g. 09XXXXXXXXX';

/** Keep only digits so "+63 917 123 4567" and "0917-123-4567" both validate. */
function digitsOnly(value) {
  return String(value ?? '').replace(/\D/g, '');
}

/** Measure UTF-8 byte length to match backend `Buffer.byteLength(password) > 72`. */
function utf8ByteLength(value) {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(value).length;
  }
  return unescape(encodeURIComponent(value)).length;
}

/**
 * The backend only accepts a single `name` string (2–100 chars), so the
 * split fields are composed back into one display name:
 *   "Juan Dela Cruz"
 */
function composeFullName({ firstName, lastName }) {
  return [firstName.trim(), lastName.trim()]
    .filter(Boolean)
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}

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

function UserIcon() {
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
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}

function MapPinIcon() {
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
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  );
}

function PhoneIcon() {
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
      <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.3 1.8.6 2.7a2 2 0 0 1-.5 2.1L8 9.6a16 16 0 0 0 6 6l1.1-1.2a2 2 0 0 1 2.1-.5c.9.3 1.8.5 2.7.6a2 2 0 0 1 1.7 2z" />
    </svg>
  );
}

/** Keyed per state so the icon re-mounts and plays a small "pop" on toggle. */
function EyeToggleIcon({ visible }) {
  if (visible) {
    return (
      <svg
        key="eye-open"
        className="hr-icon-pop"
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
      key="eye-closed"
      className="hr-icon-pop"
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

/* ------------------------------------------------------------------ */
/* Error helpers (aligned with agentAuthController & agentAuthRoutes)   */
/* ------------------------------------------------------------------ */

function getStatus(err) {
  return (
    err?.status ??
    err?.statusCode ??
    err?.response?.status ??
    err?.cause?.status ??
    0
  );
}

/** Controller and rate limiter return `{ error: '...' }`; support `message` too. */
function getMessage(err) {
  const payload = err?.response?.data ?? err?.data ?? {};
  return String(
    payload?.error ||
      payload?.message ||
      err?.error ||
      err?.message ||
      ''
  ).trim();
}

/** Maps POST /agent-auth/login failures to controller/limiter responses. */
function agentLoginError(err) {
  const status = getStatus(err);
  const message = getMessage(err);
  const payload = err?.response?.data ?? err?.data ?? {};
  const reason = String(
    err?.code || err?.reason || err?.state || payload?.status || ''
  ).toLowerCase();

  if (status === 429) {
    return (
      message ||
      'Too many login attempts. Please try again after 15 minutes.'
    );
  }

  if (status === 403) {
    if (reason.includes('reject') || /reject|not approved|declin/i.test(message)) {
      return (
        message ||
        'Your sign up was not approved. Please contact the admin.'
      );
    }
    if (reason.includes('pending') || /pending|approval|waiting/i.test(message)) {
      return message || 'Your account is waiting for admin approval.';
    }
    return message || 'Your account is waiting for admin approval.';
  }

  if (status === 401) {
    return message || 'Invalid contact number or password.';
  }

  return message || 'Login failed. Please try again.';
}

/** Maps POST /agent-auth/signup failures to controller/limiter responses. */
function agentSignupError(err) {
  const status = getStatus(err);
  const message = getMessage(err);

  if (status === 429) {
    return message || 'Too many sign up attempts. Please try again later.';
  }

  return message || 'Sign up failed. Please try again.';
}

/** Browser-side validation mirroring agentAuthController.signup. Returns '' when valid. */
function validateSignup({
  firstName,
  lastName,
  fullName,
  address,
  contactNo,
  password,
  confirmPassword,
}) {
  if (!firstName.trim()) {
    return 'Please enter your first name.';
  }
  if (!lastName.trim()) {
    return 'Please enter your last name.';
  }
  if (fullName.trim().length < 2 || fullName.length > 100) {
    return 'Enter your full name (2 to 100 characters).';
  }

  const trimmedAddress = address.trim();
  if (!trimmedAddress || address.length > 200) {
    return 'Enter your address (up to 200 characters).';
  }

  if (!/^\d{7,15}$/.test(contactNo) || contactNo.length > 30) {
    return 'Enter a valid contact number (7 to 15 digits, e.g. 09XXXXXXXXX).';
  }

  if (
    typeof password !== 'string' ||
    password.length < 8 ||
    utf8ByteLength(password) > 72
  ) {
    return 'Password must be 8 to 72 characters.';
  }

  if (password !== confirmPassword) {
    return 'Passwords do not match.';
  }

  return '';
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function LoginPage({
  logoSrc = defaultLogoImg,
  backgroundSrc = defaultBgImg,
  taglineLines = ['WHERE DREAMS', 'FIND HOME.'],
  initialMode = 'login',
}) {
  const { signIn, signInAgent, signUpAgent, isAuthenticated, role } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState(initialMode === 'signup' ? 'signup' : 'login');
  const [tab, setTab] = useState(initialMode === 'signup' ? 'agent' : 'staff'); // 'staff' | 'agent'

  // Staff (access code) login
  const [code, setCode] = useState('');
  const [showCode, setShowCode] = useState(false);

  // Agent login
  const [agentContact, setAgentContact] = useState('');
  const [agentPassword, setAgentPassword] = useState('');
  const [showAgentPassword, setShowAgentPassword] = useState(false);

  // Agent sign up
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [address, setAddress] = useState('');
  const [signupContact, setSignupContact] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showSignupPassword, setShowSignupPassword] = useState(false);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isAuthenticated && role) {
      navigate(ROLE_HOME[role] || '/unauthorized', { replace: true });
    }
  }, [isAuthenticated, role, navigate]);

  function switchMode(next) {
    if (loading) return;
    if (next === 'signup') setTab('agent');
    if (typeof window !== 'undefined') window.scrollTo({ top: 0 });
    setMode(next);
    setError('');
    setSuccess('');
    setShowCode(false);
    setShowAgentPassword(false);
    setShowSignupPassword(false);
  }

  function selectTab(next) {
    if (loading || next === tab) return;
    setTab(next);
    setError('');
  }

  /* ----------------------- Staff login (code) ----------------------- */

  async function handleStaffSubmit(e) {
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
      setError(getMessage(err) || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  /* --------------------------- Agent login -------------------------- */

  async function handleAgentSubmit(e) {
    e.preventDefault();
    setError('');

    const contact = digitsOnly(agentContact);
    if (!contact) {
      setError('Please enter your contact number.');
      return;
    }
    if (!agentPassword) {
      setError('Please enter your password.');
      return;
    }

    setLoading(true);
    try {
      const userRole = await signInAgent(contact, agentPassword);
      const home = ROLE_HOME[userRole] || ROLE_HOME.agent || '/agent/dashboard';
      navigate(home, { replace: true });
    } catch (err) {
      setError(agentLoginError(err));
    } finally {
      setLoading(false);
    }
  }

  /* --------------------------- Agent sign up ------------------------ */

  async function handleSignupSubmit(e) {
    e.preventDefault();
    setError('');
    setSuccess('');

    const contact = digitsOnly(signupContact);
    const fullName = composeFullName({
      firstName,
      lastName,
    });

    const validationError = validateSignup({
      firstName,
      lastName,
      fullName,
      address,
      contactNo: contact,
      password: signupPassword,
      confirmPassword,
    });

    if (validationError) {
      setError(validationError);
      return;
    }

    setLoading(true);
    try {
      // Controller returns 201 with `{ message: 'Sign up received. Please wait for the admin to approve your account.' }`
      const res = await signUpAgent({
        name: fullName,
        address: address.trim(),
        contact_no: contact,
        password: signupPassword,
      });

      setSuccess(
        (res && typeof res.message === 'string' && res.message.trim()) ||
          'Sign up received. Please wait for the admin to approve your account.'
      );
      setFirstName('');
      setLastName('');
      setAddress('');
      setSignupContact('');
      setSignupPassword('');
      setConfirmPassword('');
    } catch (err) {
      setError(agentSignupError(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="hr-login-page">
      <style>{`
        .hr-login-page,
        .hr-login-page *,
        .hr-login-page *::before,
        .hr-login-page *::after {
          box-sizing: border-box;
        }

        .hr-login-page {
          --hr-radius: 20px;
          --hr-control-h: 44px;
          --hr-ease: cubic-bezier(0.22, 0.8, 0.24, 1);
          --hr-spring: cubic-bezier(0.34, 1.56, 0.64, 1);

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

        /* ------------------------- Keyframes ------------------------- */

        @keyframes hr-bg-in {
          from { transform: scale(1.14); opacity: 0; }
          to   { transform: scale(1);    opacity: 1; }
        }

        @keyframes hr-bg-drift {
          from { transform: scale(1)    translate3d(0, 0, 0); }
          to   { transform: scale(1.06) translate3d(-1.2%, -1%, 0); }
        }

        @keyframes hr-fade {
          from { opacity: 0; }
          to   { opacity: 1; }
        }

        @keyframes hr-tagline-in {
          from {
            opacity: 0;
            transform: translateY(32px) scale(0.98);
            filter: blur(8px);
            letter-spacing: 0.04em;
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
            filter: blur(0);
            letter-spacing: -0.02em;
          }
        }

        @keyframes hr-panel-in-x {
          from { opacity: 0; transform: translateX(48px); }
          to   { opacity: 1; transform: translateX(0); }
        }

        @keyframes hr-panel-in-y {
          from { opacity: 0; transform: translateY(48px); }
          to   { opacity: 1; transform: translateY(0); }
        }

        @keyframes hr-logo-in {
          0%   { opacity: 0; transform: translateY(-14px) scale(0.86); }
          60%  { opacity: 1; transform: translateY(2px) scale(1.03); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }

        @keyframes hr-rise {
          from { opacity: 0; transform: translateY(16px); }
          to   { opacity: 1; transform: translateY(0); }
        }

        @keyframes hr-form-swap {
          from { opacity: 0; transform: translateX(14px); }
          to   { opacity: 1; transform: translateX(0); }
        }

        @keyframes hr-error-in {
          0%   { opacity: 0; transform: translateX(0) translateY(-6px); }
          20%  { opacity: 1; transform: translateX(-6px); }
          40%  { transform: translateX(5px); }
          60%  { transform: translateX(-3px); }
          80%  { transform: translateX(2px); }
          100% { opacity: 1; transform: translateX(0); }
        }

        @keyframes hr-icon-pop {
          0%   { opacity: 0; transform: scale(0.5) rotate(-18deg); }
          70%  { opacity: 1; transform: scale(1.14) rotate(4deg); }
          100% { opacity: 1; transform: scale(1) rotate(0); }
        }

        @keyframes hr-pop-in {
          0%   { opacity: 0; transform: scale(0.92) translateY(10px); }
          60%  { opacity: 1; transform: scale(1.02) translateY(0); }
          100% { opacity: 1; transform: scale(1); }
        }

        @keyframes hr-shimmer {
          from { background-position: 200% 0; }
          to   { background-position: -200% 0; }
        }

        /* Even 50/50 split on desktop */
        .hr-hero-panel {
          position: relative;
          flex: 1 1 0;
          min-width: 0;
          min-height: 100vh;
          min-height: 100dvh;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: flex-start;
          padding: clamp(32px, 4vw, 56px) clamp(24px, 4vw, 48px);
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
          will-change: transform;
          animation:
            hr-bg-in 1.8s var(--hr-ease) backwards,
            hr-bg-drift 30s ease-in-out 1.8s infinite alternate;
        }

        .hr-hero-overlay {
          position: absolute;
          inset: 0;
          background: linear-gradient(
            180deg,
            rgba(235, 245, 238, 0.34) 0%,
            rgba(255, 255, 255, 0.06) 50%,
            rgba(20, 42, 24, 0.12) 100%
          );
          z-index: 1;
          pointer-events: none;
          animation: hr-fade 1.4s ease-out 0.2s backwards;
        }

        .hr-hero-tagline {
          position: relative;
          z-index: 2;
          margin: 0;
          max-width: 100%;
          text-align: center;
          font-size: clamp(1.9rem, 3.2vw, 3.25rem);
          font-weight: 900;
          line-height: 1.08;
          letter-spacing: -0.02em;
          text-transform: uppercase;
          color: #118249;
          text-shadow: 0 1px 10px rgba(255, 255, 255, 0.55);
          overflow-wrap: anywhere;
        }

        .hr-tagline-line {
          display: inline-block;
          will-change: transform, opacity, filter;
          animation: hr-tagline-in 1s var(--hr-ease) backwards;
        }

        .hr-form-panel {
          position: relative;
          z-index: 2;
          flex: 1 1 0;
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
          padding: clamp(32px, 4vw, 52px) clamp(24px, 4vw, 48px);
          padding-left: calc(clamp(24px, 4vw, 48px) + var(--hr-radius));
          animation: hr-panel-in-x 0.9s var(--hr-ease) 0.1s backwards;
        }

        /* The card's top offset is sized for the (taller) sign up form and
           is the same in both modes, so the logo never moves when
           switching between sign in and sign up. */
        .hr-form-panel {
          align-items: flex-start;
        }

        .hr-login-card {
          width: 100%;
          max-width: 360px;
          display: flex;
          flex-direction: column;
          align-items: center;
          margin-top: max(0px, calc((100vh - 800px) / 2));
          margin-top: max(0px, calc((100dvh - 800px) / 2));
          transition: max-width 0.5s var(--hr-ease);
        }

        .hr-login-card.is-signup {
          max-width: 440px;
        }

        .hr-form > .hr-field-row:first-child {
          margin-top: 0;
        }

        .hr-logo-link {
          display: flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 24px;
          width: 100%;
          animation: hr-logo-in 0.9s var(--hr-ease) 0.35s backwards;
        }

        .hr-logo-img {
          display: block;
          width: 168px;
          max-width: 100%;
          height: auto;
          object-fit: contain;
          transition: transform 0.4s var(--hr-spring), filter 0.3s ease;
        }

        .hr-logo-img:hover {
          transform: scale(1.05);
          filter: drop-shadow(0 6px 10px rgba(17, 130, 73, 0.18));
        }

        /* ----------------------------- Tabs ----------------------------- */

        .hr-tabs {
          position: relative;
          display: grid;
          grid-template-columns: 1fr 1fr;
          width: 100%;
          gap: 4px;
          padding: 4px;
          margin-bottom: 20px;
          background-color: #e7eee1;
          border-radius: 9px;
          animation: hr-rise 0.5s var(--hr-ease) 0.1s backwards;
        }

        /* Sliding white pill that follows the active tab */
        .hr-tab-indicator {
          position: absolute;
          top: 4px;
          bottom: 4px;
          left: 4px;
          width: calc((100% - 12px) / 2);
          background-color: #ffffff;
          border-radius: 7px;
          box-shadow: 0 1px 4px rgba(15, 23, 42, 0.08);
          transition: transform 0.45s var(--hr-spring);
          will-change: transform;
          pointer-events: none;
        }

        .hr-tab {
          position: relative;
          z-index: 1;
          width: 100%;
          min-height: 36px;
          padding: 8px 12px;
          border: none;
          border-radius: 7px;
          background: transparent;
          font-family: inherit;
          font-size: 0.85rem;
          font-weight: 700;
          color: #556258;
          cursor: pointer;
          white-space: nowrap;
          transition: color 0.25s ease, transform 0.15s ease;
        }

        .hr-tab:hover:not(.is-active) {
          color: #118249;
        }

        .hr-tab:active:not(:disabled) {
          transform: scale(0.96);
        }

        .hr-tab.is-active {
          color: #118249;
        }

        .hr-tab:focus-visible {
          outline: 2px solid #118249;
          outline-offset: 1px;
        }

        /* ----------------------------- Form ----------------------------- */

        .hr-form {
          width: 100%;
          display: flex;
          flex-direction: column;
          align-items: stretch;
          animation: hr-form-swap 0.45s var(--hr-ease) backwards;
        }

        /* Staggered entrance for every row of the form */
        .hr-form > * {
          animation: hr-rise 0.6s var(--hr-ease) backwards;
        }
        .hr-form > *:nth-child(1)  { animation-delay: 0.10s; }
        .hr-form > *:nth-child(2)  { animation-delay: 0.16s; }
        .hr-form > *:nth-child(3)  { animation-delay: 0.22s; }
        .hr-form > *:nth-child(4)  { animation-delay: 0.28s; }
        .hr-form > *:nth-child(5)  { animation-delay: 0.34s; }
        .hr-form > *:nth-child(6)  { animation-delay: 0.40s; }
        .hr-form > *:nth-child(7)  { animation-delay: 0.46s; }
        .hr-form > *:nth-child(8)  { animation-delay: 0.52s; }
        .hr-form > *:nth-child(9)  { animation-delay: 0.58s; }
        .hr-form > *:nth-child(10) { animation-delay: 0.64s; }
        .hr-form > *:nth-child(11) { animation-delay: 0.70s; }
        .hr-form > *:nth-child(12) { animation-delay: 0.76s; }

        .hr-form-title {
          margin: 0 0 18px;
          font-size: 1.1rem;
          font-weight: 800;
          color: #118249;
          text-align: center;
          letter-spacing: -0.01em;
          animation: hr-rise 0.5s var(--hr-ease) 0.05s backwards;
        }

        .hr-field {
          width: 100%;
          display: flex;
          flex-direction: column;
          align-items: center;
          margin-top: 14px;
        }

        .hr-form > .hr-field:first-child {
          margin-top: 0;
        }

        .hr-label {
          width: 100%;
          font-size: 0.9rem;
          font-weight: 700;
          color: #118249;
          text-align: left;
          margin-bottom: 6px;
          transition: letter-spacing 0.3s ease, transform 0.3s var(--hr-ease);
        }

        .hr-field:focus-within .hr-label {
          letter-spacing: 0.015em;
          transform: translateY(-1px);
        }

        .hr-field-hint {
          width: 100%;
          margin: 6px 0 0;
          font-size: 0.75rem;
          color: #6b7280;
          text-align: center;
        }

        .hr-field-row {
          width: 100%;
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
          align-items: start;
          margin-top: 14px;
        }

        .hr-field-row > .hr-field {
          margin-top: 0;
        }

        .hr-input-wrapper {
          position: relative;
          display: flex;
          align-items: center;
          width: 100%;
          min-height: var(--hr-control-h);
          background-color: #ffffff;
          border: 1px solid #dce2d7;
          border-radius: 7px;
          box-shadow: 0 2px 6px rgba(16, 24, 40, 0.04);
          transition:
            border-color 0.2s ease,
            box-shadow 0.25s ease,
            transform 0.25s var(--hr-ease);
          overflow: hidden;
        }

        .hr-input-wrapper:hover {
          border-color: #b9c9b3;
        }

        .hr-input-wrapper:focus-within {
          border-color: #118249;
        }

        .hr-input-icon-left {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          padding-left: 12px;
          color: #6b7280;
          pointer-events: none;
          flex-shrink: 0;
          transition: color 0.25s ease, transform 0.35s var(--hr-spring);
        }

        .hr-input-wrapper:focus-within .hr-input-icon-left {
          color: #118249;
          transform: scale(1.12);
        }

        .hr-input {
          flex: 1;
          min-width: 0;
          width: 100%;
          height: var(--hr-control-h);
          border: none;
          outline: none;
          background: transparent;
          padding: 0 10px;
          font-family: inherit;
          font-size: 0.92rem;
          color: #1f2937;
        }

        .hr-input::placeholder {
          color: #9ca3af;
          transition: opacity 0.25s ease, transform 0.25s ease;
        }

        .hr-input:focus::placeholder {
          opacity: 0.45;
          transform: translateX(4px);
        }

        .hr-input-center {
          text-align: center;
          text-transform: uppercase;
          padding-left: 10px;
          padding-right: 10px;
        }

        .hr-select {
          flex: 1;
          min-width: 0;
          width: 100%;
          height: var(--hr-control-h);
          border: none;
          outline: none;
          background: transparent;
          padding: 0 28px 0 12px;
          font-family: inherit;
          font-size: 0.92rem;
          color: #1f2937;
          appearance: none;
          -webkit-appearance: none;
          -moz-appearance: none;
          cursor: pointer;
        }

        .hr-select:disabled {
          cursor: not-allowed;
          color: #9ca3af;
        }

        .hr-select-arrow {
          position: absolute;
          right: 12px;
          top: 50%;
          transform: translateY(-50%);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          color: #6b7280;
          pointer-events: none;
          transition: transform 0.35s var(--hr-spring), color 0.25s ease;
        }

        .hr-input-wrapper:focus-within .hr-select-arrow {
          color: #118249;
          transform: translateY(-50%) rotate(180deg);
        }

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
          transition: color 0.2s ease, transform 0.15s ease;
        }

        .hr-toggle-btn:hover:not(:disabled) {
          color: #118249;
        }

        .hr-toggle-btn:active:not(:disabled) {
          transform: scale(0.88);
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

        .hr-icon-pop {
          animation: hr-icon-pop 0.4s var(--hr-spring) both;
        }

        .hr-error {
          margin: 10px 0 0;
          font-size: 0.82rem;
          font-weight: 500;
          color: #dc2626;
          text-align: center;
          animation: hr-error-in 0.55s ease-out both !important;
        }

        .hr-submit-btn {
          position: relative;
          overflow: hidden;
          margin-top: 16px;
          width: 100%;
          min-height: var(--hr-control-h);
          padding: 0 16px;
          border: none;
          border-radius: 7px;
          background-color: #118249;
          color: #ffffff;
          font-family: inherit;
          font-size: 0.95rem;
          font-weight: 700;
          cursor: pointer;
          box-shadow: 0 3px 8px rgba(17, 130, 73, 0.22);
          transition:
            background-color 0.2s ease,
            transform 0.2s var(--hr-ease),
            box-shadow 0.25s ease;
        }

        /* Light sweep across the button on hover */
        .hr-submit-btn::after {
          content: '';
          position: absolute;
          top: 0;
          left: -80%;
          width: 50%;
          height: 100%;
          background: linear-gradient(
            100deg,
            transparent 0%,
            rgba(255, 255, 255, 0.28) 50%,
            transparent 100%
          );
          transform: skewX(-20deg);
          pointer-events: none;
        }

        .hr-submit-btn:hover:not(:disabled) {
          background-color: #0d693a;
          transform: translateY(-2px);
          box-shadow: 0 8px 18px rgba(17, 130, 73, 0.3);
        }

        .hr-submit-btn:hover:not(:disabled)::after {
          left: 130%;
          transition: left 0.7s var(--hr-ease);
        }

        .hr-submit-btn:active:not(:disabled) {
          transform: translateY(1px) scale(0.99);
          box-shadow: 0 2px 5px rgba(17, 130, 73, 0.2);
          transition-duration: 0.08s;
        }

        .hr-submit-btn:focus-visible {
          outline: 2px solid #0d693a;
          outline-offset: 2px;
        }

        .hr-submit-btn:disabled {
          opacity: 0.65;
          cursor: not-allowed;
        }

        /* Moving shimmer while a request is in flight */
        .hr-submit-btn.is-loading {
          background-image: linear-gradient(
            110deg,
            rgba(255, 255, 255, 0) 30%,
            rgba(255, 255, 255, 0.22) 50%,
            rgba(255, 255, 255, 0) 70%
          );
          background-size: 200% 100%;
          animation: hr-shimmer 1.3s linear infinite;
        }

        .hr-hint {
          margin: 14px 0 0;
          font-size: 0.8rem;
          color: #556258;
          text-align: center;
        }

        .hr-hint-admin {
          font-weight: 700;
          color: #118249;
        }

        .hr-link-btn {
          position: relative;
          background: none;
          border: none;
          padding: 0;
          font-family: inherit;
          font-size: inherit;
          font-weight: 700;
          color: #118249;
          cursor: pointer;
          text-decoration: underline;
          text-underline-offset: 2px;
          text-decoration-color: rgba(17, 130, 73, 0.35);
          transition:
            color 0.2s ease,
            text-decoration-color 0.2s ease,
            text-underline-offset 0.25s ease;
        }

        .hr-link-btn:hover {
          color: #0d693a;
          text-decoration-color: #0d693a;
          text-underline-offset: 4px;
        }

        .hr-link-btn:focus-visible {
          outline: 2px solid #118249;
          outline-offset: 2px;
          border-radius: 4px;
        }

        /* -------------------------- Sign up done ------------------------ */

        .hr-success {
          width: 100%;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 12px;
          padding: 20px 16px;
          background-color: #eaf6ee;
          border: 1px solid #bfe3cd;
          border-radius: 9px;
          text-align: center;
          animation: hr-pop-in 0.6s var(--hr-spring) backwards;
        }

        .hr-success-text {
          margin: 0;
          font-size: 0.9rem;
          font-weight: 600;
          line-height: 1.45;
          color: #0d693a;
        }

        @media (max-width: 768px) {
          .hr-login-page {
            --hr-radius: 18px;
            flex-direction: column;
          }

          .hr-hero-panel {
            flex: none;
            width: 100%;
            min-height: 24vh;
            min-height: 24dvh;
            padding: 24px 20px;
            padding-bottom: calc(24px + var(--hr-radius));
          }

          .hr-form-panel {
            flex: 1 1 auto;
            width: 100%;
            min-height: 0;
            margin-left: 0;
            margin-top: calc(var(--hr-radius) * -1);
            padding: calc(32px + var(--hr-radius)) 20px 32px;
            border-top-left-radius: var(--hr-radius);
            border-top-right-radius: var(--hr-radius);
            border-bottom-left-radius: 0;
            box-shadow: 0 -8px 24px rgba(15, 23, 42, 0.06);
            align-items: flex-start;
            animation: hr-panel-in-y 0.9s var(--hr-ease) 0.1s backwards;
          }

          .hr-login-card {
            max-width: min(92vw, 360px);
            margin-top: 0;
          }

          .hr-input,
          .hr-select {
            font-size: 16px;
          }

          .hr-logo-img {
            width: 148px;
          }
        }

        /* Respect users who prefer reduced motion */
        @media (prefers-reduced-motion: reduce) {
          .hr-login-page *,
          .hr-login-page *::before,
          .hr-login-page *::after {
            animation-duration: 0.01ms !important;
            animation-delay: 0s !important;
            animation-iteration-count: 1 !important;
            transition-duration: 0.01ms !important;
            transition-delay: 0s !important;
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
              <span
                className="hr-tagline-line"
                style={{ animationDelay: `${0.45 + index * 0.22}s` }}
              >
                {line}
              </span>
              {index < taglineLines.length - 1 && <br />}
            </span>
          ))}
        </h1>
      </section>

      <main className="hr-form-panel">
        <div
          className={`hr-login-card${mode === 'signup' ? ' is-signup' : ''}`}
        >
          <div className="hr-logo-link">
            <img
              src={logoSrc}
              alt="Haruhay Realty"
              className="hr-logo-img"
            />
          </div>

          {mode === 'login' ? (
            <>
              <div className="hr-tabs" role="tablist" aria-label="Sign in as">
                <span
                  className="hr-tab-indicator"
                  aria-hidden="true"
                  style={{
                    transform:
                      tab === 'agent'
                        ? 'translateX(calc(100% + 4px))'
                        : 'translateX(0)',
                  }}
                />
                <button
                  type="button"
                  role="tab"
                  id="tab-staff"
                  aria-selected={tab === 'staff'}
                  aria-controls="panel-staff"
                  className={`hr-tab${tab === 'staff' ? ' is-active' : ''}`}
                  onClick={() => selectTab('staff')}
                >
                  Staff
                </button>
                <button
                  type="button"
                  role="tab"
                  id="tab-agent"
                  aria-selected={tab === 'agent'}
                  aria-controls="panel-agent"
                  className={`hr-tab${tab === 'agent' ? ' is-active' : ''}`}
                  onClick={() => selectTab('agent')}
                >
                  Agent
                </button>
              </div>

              {tab === 'staff' ? (
                <form
                  key="staff-form"
                  className="hr-form"
                  onSubmit={handleStaffSubmit}
                  noValidate
                  role="tabpanel"
                  id="panel-staff"
                  aria-labelledby="tab-staff"
                >
                  <div className="hr-field">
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
                  </div>

                  {error && (
                    <p className="hr-error" role="alert" key={error}>
                      {error}
                    </p>
                  )}

                  <button
                    className={`hr-submit-btn${loading ? ' is-loading' : ''}`}
                    type="submit"
                    disabled={loading}
                  >
                    {loading ? 'Verifying…' : 'Sign In'}
                  </button>

                  <p className="hr-hint">
                    Don't have a code? Contact your{' '}
                    <span className="hr-hint-admin">Administrator.</span>
                  </p>
                </form>
              ) : (
                <form
                  key="agent-form"
                  className="hr-form"
                  onSubmit={handleAgentSubmit}
                  noValidate
                  role="tabpanel"
                  id="panel-agent"
                  aria-labelledby="tab-agent"
                >
                  <div className="hr-field">
                    <label className="hr-label" htmlFor="agentContact">
                      Contact Number
                    </label>

                    <div className="hr-input-wrapper">
                      <span className="hr-input-icon-left">
                        <PhoneIcon />
                      </span>

                      <input
                        id="agentContact"
                        className="hr-input"
                        type="tel"
                        inputMode="numeric"
                        value={agentContact}
                        onChange={(e) =>
                          setAgentContact(digitsOnly(e.target.value))
                        }
                        placeholder="09XXXXXXXXX"
                        autoComplete="tel"
                        maxLength={15}
                        autoFocus
                        disabled={loading}
                        aria-invalid={error ? 'true' : 'false'}
                      />
                    </div>

                    <p className="hr-field-hint">{CONTACT_HINT}</p>
                  </div>

                  <div className="hr-field">
                    <label className="hr-label" htmlFor="agentPassword">
                      Password
                    </label>

                    <div className="hr-input-wrapper">
                      <span className="hr-input-icon-left">
                        <LockIcon />
                      </span>

                      <input
                        id="agentPassword"
                        className="hr-input"
                        type={showAgentPassword ? 'text' : 'password'}
                        value={agentPassword}
                        onChange={(e) => setAgentPassword(e.target.value)}
                        placeholder="Enter Password"
                        autoComplete="current-password"
                        maxLength={200}
                        disabled={loading}
                        aria-invalid={error ? 'true' : 'false'}
                      />

                      <button
                        type="button"
                        className="hr-toggle-btn"
                        onClick={() => setShowAgentPassword((prev) => !prev)}
                        aria-label={
                          showAgentPassword ? 'Hide password' : 'Show password'
                        }
                        disabled={loading}
                      >
                        <EyeToggleIcon visible={showAgentPassword} />
                      </button>
                    </div>
                  </div>

                  {error && (
                    <p className="hr-error" role="alert" key={error}>
                      {error}
                    </p>
                  )}

                  <button
                    className={`hr-submit-btn${loading ? ' is-loading' : ''}`}
                    type="submit"
                    disabled={loading}
                  >
                    {loading ? 'Verifying…' : 'Sign In'}
                  </button>

                  <p className="hr-hint">
                    Don't have an account?{' '}
                    <button
                      type="button"
                      className="hr-link-btn"
                      onClick={() => switchMode('signup')}
                    >
                      Sign up.
                    </button>
                  </p>
                </form>
              )}
            </>
          ) : (
            <>
              <h2 className="hr-form-title">Create your agent account</h2>

              {success ? (
                <div className="hr-success" role="status">
                  <p className="hr-success-text">{success}</p>
                  <button
                    type="button"
                    className="hr-link-btn"
                    onClick={() => switchMode('login')}
                  >
                    Back to sign in
                  </button>
                </div>
              ) : (
                <form
                  key="signup-form"
                  className="hr-form"
                  onSubmit={handleSignupSubmit}
                  noValidate
                >
                  <div className="hr-field-row">
                  <div className="hr-field">
                    <label className="hr-label" htmlFor="signupFirstName">
                      First Name
                    </label>

                    <div className="hr-input-wrapper">
                      <span className="hr-input-icon-left">
                        <UserIcon />
                      </span>

                      <input
                        id="signupFirstName"
                        className="hr-input"
                        type="text"
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        placeholder="Juan"
                        autoComplete="given-name"
                        maxLength={45}
                        autoFocus
                        disabled={loading}
                      />
                    </div>
                  </div>

                  <div className="hr-field">
                    <label className="hr-label" htmlFor="signupLastName">
                      Last Name
                    </label>

                    <div className="hr-input-wrapper">
                      <span className="hr-input-icon-left">
                        <UserIcon />
                      </span>

                      <input
                        id="signupLastName"
                        className="hr-input"
                        type="text"
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        placeholder="Dela Cruz"
                        autoComplete="family-name"
                        maxLength={45}
                        disabled={loading}
                      />
                    </div>
                  </div>
                  </div>

                  <div className="hr-field">
                    <label className="hr-label" htmlFor="signupAddress">
                      Address
                    </label>

                    <div className="hr-input-wrapper">
                      <span className="hr-input-icon-left">
                        <MapPinIcon />
                      </span>

                      <input
                        id="signupAddress"
                        className="hr-input"
                        type="text"
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="Street, Barangay, City"
                        autoComplete="street-address"
                        maxLength={200}
                        disabled={loading}
                      />
                    </div>
                  </div>

                  <div className="hr-field">
                    <label className="hr-label" htmlFor="signupContact">
                      Contact Number
                    </label>

                    <div className="hr-input-wrapper">
                      <span className="hr-input-icon-left">
                        <PhoneIcon />
                      </span>

                      <input
                        id="signupContact"
                        className="hr-input"
                        type="tel"
                        inputMode="numeric"
                        value={signupContact}
                        onChange={(e) =>
                          setSignupContact(digitsOnly(e.target.value))
                        }
                        placeholder="09XXXXXXXXX"
                        autoComplete="tel"
                        maxLength={15}
                        disabled={loading}
                      />
                    </div>

                    <p className="hr-field-hint">{CONTACT_HINT}</p>
                  </div>

                  <div className="hr-field-row">
                  <div className="hr-field">
                    <label className="hr-label" htmlFor="signupPassword">
                      Password
                    </label>

                    <div className="hr-input-wrapper">
                      <span className="hr-input-icon-left">
                        <LockIcon />
                      </span>

                      <input
                        id="signupPassword"
                        className="hr-input"
                        type={showSignupPassword ? 'text' : 'password'}
                        value={signupPassword}
                        onChange={(e) => setSignupPassword(e.target.value)}
                        placeholder="Min. 8 characters"
                        autoComplete="new-password"
                        maxLength={72}
                        disabled={loading}
                      />

                      <button
                        type="button"
                        className="hr-toggle-btn"
                        onClick={() => setShowSignupPassword((prev) => !prev)}
                        aria-label={
                          showSignupPassword ? 'Hide password' : 'Show password'
                        }
                        disabled={loading}
                      >
                        <EyeToggleIcon visible={showSignupPassword} />
                      </button>
                    </div>
                  </div>

                  <div className="hr-field">
                    <label className="hr-label" htmlFor="signupConfirm">
                      Confirm Password
                    </label>

                    <div className="hr-input-wrapper">
                      <span className="hr-input-icon-left">
                        <LockIcon />
                      </span>

                      <input
                        id="signupConfirm"
                        className="hr-input"
                        type={showSignupPassword ? 'text' : 'password'}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Re-enter password"
                        autoComplete="new-password"
                        maxLength={72}
                        disabled={loading}
                      />
                    </div>
                  </div>
                  </div>

                  {error && (
                    <p className="hr-error" role="alert" key={error}>
                      {error}
                    </p>
                  )}

                  <button
                    className={`hr-submit-btn${loading ? ' is-loading' : ''}`}
                    type="submit"
                    disabled={loading}
                  >
                    {loading ? 'Submitting…' : 'Sign Up'}
                  </button>

                  <p className="hr-hint">
                    Already have an account?{' '}
                    <button
                      type="button"
                      className="hr-link-btn"
                      onClick={() => switchMode('login')}
                    >
                      Sign in.
                    </button>
                  </p>
                </form>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}