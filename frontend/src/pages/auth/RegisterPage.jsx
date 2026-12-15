import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, Mail, Lock, UserPlus, AlertCircle } from 'lucide-react';
import Logo from '../../components/common/Logo';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import Card from '../../components/common/Card';
import { useAuth } from '../../context/AuthContext';
import { useAudio } from '../../context/AudioContext';
import { useI18n } from '../../context/I18nContext';

/**
 * Player Registration Page
 * Features official AERVYN logo, secure inputs, validation, Sanctum integration
 */
export default function RegisterPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [optionalAnalytics, setOptionalAnalytics] = useState(false);
  const [marketingConsent, setMarketingConsent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const { register } = useAuth();
  const { playClick } = useAudio();
  const { t } = useI18n();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (password !== passwordConfirmation) {
      setError('Passwords do not match. Please re-enter.');
      return;
    }

    if (password.length < 8) {
      setError('Password must contain at least 8 characters.');
      return;
    }

    if (!acceptedTerms) {
      setError('Please acknowledge the draft Privacy Policy & Terms of Service to create an account.');
      return;
    }

    setLoading(true);
    playClick();

    try {
      await register(name, email, password, passwordConfirmation, {
        accepted_terms: acceptedTerms,
        optional_analytics_consent: optionalAnalytics,
        marketing_consent: marketingConsent
      });
      navigate('/play');
    } catch (err) {
      const apiErrors = err.response?.data?.errors;
      const firstFieldError = apiErrors ? Object.values(apiErrors).flat()[0] : null;
      setError(firstFieldError || err.response?.data?.message || err.userFriendlyMessage || 'Registration failed. Please check your details.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: 'calc(100vh - 74px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '2.5rem 1rem',
        background: 'radial-gradient(circle at center, rgba(112, 71, 255, 0.08) 0%, rgba(8, 11, 24, 0.98) 70%)'
      }}
    >
      <div style={{ width: '100%', maxWidth: '460px' }}>
        <Card
          className="cyber-border"
          style={{
            padding: '2.5rem 2rem',
            textAlign: 'center',
            borderColor: 'var(--border-purple)'
          }}
          hover={false}
        >
          {/* Official Brand Logo */}
          <div style={{ marginBottom: '1.75rem' }}>
            <Logo size="md" glow={true} showTagline={true} />
          </div>

          <h2 style={{ fontSize: '1.4rem', color: '#FFFFFF', marginBottom: '0.5rem', letterSpacing: '0.04em' }}>
            {t('auth.registerTitle', 'Player Registration')}
          </h2>
          <p style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', marginBottom: '1.75rem' }}>
            {t('auth.registerSubtitle', 'Initialize your temporal profile and begin the adventure.')}
          </p>

          {error && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                background: 'rgba(239, 68, 68, 0.15)',
                border: '1px solid var(--color-danger)',
                color: '#FCA5A5',
                padding: '0.75rem 1rem',
                borderRadius: 'var(--radius-sm)',
                fontSize: '0.82rem',
                marginBottom: '1.5rem',
                textAlign: 'left'
              }}
            >
              <AlertCircle size={18} style={{ flexShrink: 0 }} />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ textAlign: 'left' }}>
            <Input
              label={t('auth.nameLabel', 'Explorer Name')}
              type="text"
              placeholder="e.g. ChronosWalker"
              icon={User}
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />

            <Input
              label={t('auth.emailLabel', 'Email Address')}
              type="email"
              placeholder="player@aervyn.com"
              icon={Mail}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <Input
              label={`${t('auth.passwordLabel', 'Password')} (8+)`}
              type="password"
              placeholder="••••••••••••"
              icon={Lock}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            <Input
              label={t('auth.confirmPasswordLabel', 'Confirm Password')}
              type="password"
              placeholder="••••••••••••"
              icon={Lock}
              value={passwordConfirmation}
              onChange={(e) => setPasswordConfirmation(e.target.value)}
              required
            />

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem', marginTop: '0.75rem', marginBottom: '0.75rem', fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>
              <label style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem', cursor: 'pointer' }}>
                <input type="checkbox" checked={acceptedTerms} onChange={(e) => setAcceptedTerms(e.target.checked)} style={{ marginTop: '3px' }} />
                <span>
                  I acknowledge the{' '}
                  <Link to="/privacy" style={{ color: 'var(--color-cyan)' }}>Privacy Policy</Link> and{' '}
                  <Link to="/terms" style={{ color: 'var(--color-cyan)' }}>Terms of Service</Link> (required for essential account & cloud save persistence).
                </span>
              </label>
              <label style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem', cursor: 'pointer' }}>
                <input type="checkbox" checked={optionalAnalytics} onChange={(e) => setOptionalAnalytics(e.target.checked)} style={{ marginTop: '3px' }} />
                <span>Optional: Allow pseudonymous gameplay pacing & UX analytics (can be withdrawn anytime).</span>
              </label>
              <label style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem', cursor: 'pointer' }}>
                <input type="checkbox" checked={marketingConsent} onChange={(e) => setMarketingConsent(e.target.checked)} style={{ marginTop: '3px' }} />
                <span>Optional: Receive expansion & seasonal release updates.</span>
              </label>
            </div>

            <Button
              type="submit"
              variant="purple"
              fullWidth
              size="md"
              loading={loading}
              icon={UserPlus}
              style={{ marginTop: '0.75rem' }}
            >
              {t('auth.createAccount', 'Create Account')}
            </Button>
          </form>

          <div
            style={{
              marginTop: '1.75rem',
              paddingTop: '1.25rem',
              borderTop: '1px solid var(--border-subtle)',
              fontSize: '0.85rem',
              color: 'var(--color-text-muted)'
            }}
          >
            {t('auth.alreadyExplorer', 'Already an explorer?')}{' '}
            <Link to="/login" onClick={playClick} style={{ color: 'var(--color-cyan)', fontWeight: 600 }}>
              {t('auth.signIn', 'Sign In')}
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}
