import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, RefreshCw, Compass, X, Gamepad2 } from 'lucide-react';

/**
 * Global Frontend API & Network Error Recovery Overlay
 * Displays clean, non-technical recovery actions when backend API connectivity fails or times out.
 */
export default function GlobalErrorToast() {
  const [errorState, setErrorState] = useState(null);

  useEffect(() => {
    const handleApiError = (e) => {
      const { kind, message, expectedAvailability, supportContact } = e.detail || {};
      setErrorState({
        kind: kind || 'network',
        message: message || 'Connection interrupted. Please retry.',
        expectedAvailability: expectedAvailability || '',
        supportContact: supportContact || ''
      });
    };

    window.addEventListener('aervyn:api-error', handleApiError);
    return () => window.removeEventListener('aervyn:api-error', handleApiError);
  }, []);

  if (!errorState) return null;

  return (
    <div
      role="alert"
      aria-live="assertive"
      style={{
        position: 'fixed',
        bottom: '1.25rem',
        right: '1.25rem',
        zIndex: 9998,
        maxWidth: '400px',
        width: 'calc(100vw - 2.5rem)',
        background: 'rgba(8, 11, 24, 0.96)',
        border: '1px solid rgba(245, 185, 66, 0.5)',
        borderRadius: '12px',
        padding: '1rem 1.15rem',
        boxShadow: '0 12px 40px rgba(0, 0, 0, 0.75)',
        backdropFilter: 'blur(12px)'
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#F5B942', fontWeight: 700, fontSize: '0.86rem' }}>
          <AlertTriangle size={17} />
          <span>{errorState.kind === 'maintenance' ? 'Scheduled Maintenance Notice' : 'Connection & Service Notice'}</span>
        </div>
        <button
          type="button"
          onClick={() => setErrorState(null)}
          aria-label="Dismiss error notice"
          style={{ color: '#94A3B8', padding: '2px', cursor: 'pointer' }}
        >
          <X size={16} />
        </button>
      </div>

      <p style={{ fontSize: '0.82rem', color: '#E2E8F0', margin: '0.5rem 0 0.65rem 0', lineHeight: 1.5 }}>
        {errorState.message}
      </p>

      {errorState.kind === 'maintenance' && (
        <div style={{ fontSize: '0.75rem', color: '#94A3B8', marginBottom: '0.75rem', lineHeight: 1.5 }}>
          <div>Your saved progress remains safe in database storage.</div>
          {errorState.expectedAvailability && <div>Expected availability: {errorState.expectedAvailability}</div>}
          {errorState.supportContact && <div>Support contact: {errorState.supportContact}</div>}
        </div>
      )}

      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
        <button
          type="button"
          onClick={() => window.location.reload()}
          style={{
            padding: '0.35rem 0.7rem',
            borderRadius: '6px',
            background: 'rgba(0, 217, 255, 0.16)',
            border: '1px solid rgba(0, 217, 255, 0.45)',
            color: '#00D9FF',
            fontSize: '0.75rem',
            fontWeight: 700,
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
            cursor: 'pointer'
          }}
        >
          <RefreshCw size={13} /> Retry
        </button>

        <Link
          to="/launcher"
          onClick={() => setErrorState(null)}
          style={{
            padding: '0.35rem 0.7rem',
            borderRadius: '6px',
            background: 'rgba(255, 255, 255, 0.06)',
            border: '1px solid rgba(255, 255, 255, 0.14)',
            color: '#E2E8F0',
            fontSize: '0.75rem',
            fontWeight: 600,
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px'
          }}
        >
          <Gamepad2 size={13} /> Launcher
        </Link>

        <Link
          to="/player/dashboard"
          onClick={() => setErrorState(null)}
          style={{
            padding: '0.35rem 0.7rem',
            borderRadius: '6px',
            background: 'rgba(255, 255, 255, 0.06)',
            border: '1px solid rgba(255, 255, 255, 0.14)',
            color: '#E2E8F0',
            fontSize: '0.75rem',
            fontWeight: 600,
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px'
          }}
        >
          <Compass size={13} /> Dashboard
        </Link>
      </div>
    </div>
  );
}
