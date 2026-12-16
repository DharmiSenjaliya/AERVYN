import { useState } from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { Volume2, VolumeX, Menu, X, Play, Compass } from 'lucide-react';
import Logo from '../components/common/Logo';
import Button from '../components/common/Button';
import { useAudio } from '../context/AudioContext';
import { useAuth } from '../context/AuthContext';
import { useBranding } from '../context/BrandingContext';
import { useI18n } from '../context/I18nContext';

/**
 * Clean Game-Focused Public Layout
 * Keeps navigation minimal (Title Screen, Worlds, Trailer, Auth, Play) without SaaS bloat.
 */
export default function PublicLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { muted, toggleMute, playClick } = useAudio();
  const { isAuthenticated } = useAuth();
  const { branding } = useBranding();
  const { t } = useI18n();
  const location = useLocation();

  const navLinks = [
    { label: t('nav.home', 'Title Screen'), path: '/' },
    { label: t('nav.worlds', 'Worlds'), path: '/showcase' },
    { label: t('nav.trailer', 'Trailer'), path: '/trailer' }
  ];

  const handleNavClick = () => {
    playClick();
    setMobileMenuOpen(false);
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: 'var(--bg-primary)',
        color: 'var(--color-text)',
        position: 'relative'
      }}
    >
      {/* Accessibility Skip Link */}
      <a href="#main-content" className="skip-to-content">
        {t('nav.skipToContent', 'Skip to Main Content')}
      </a>

      {/* Top Navigation Bar */}
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 'var(--z-nav)',
          background: 'rgba(8, 11, 24, 0.85)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          borderBottom: '1px solid var(--border-subtle)',
          transition: 'all var(--transition-normal)'
        }}
      >
        <div
          className="app-container"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            height: '74px'
          }}
        >
          {/* Official Brand Logo */}
          <Logo size="sm" linkTo="/" showTagline={true} />

          {/* Desktop Navigation Links */}
          <nav
            style={{
              display: 'none',
              alignItems: 'center',
              gap: '1.75rem'
            }}
            className="desktop-nav"
          >
            {navLinks.map((link) => (
              <a
                key={link.label}
                href={link.path}
                onClick={handleNavClick}
                style={{
                  color: location.pathname === link.path ? 'var(--color-cyan)' : 'var(--color-text-secondary)',
                  fontSize: '0.88rem',
                  fontWeight: 600,
                  letterSpacing: '0.04em',
                  textTransform: 'uppercase',
                  transition: 'color var(--transition-fast)'
                }}
              >
                {link.label}
              </a>
            ))}
          </nav>

          {/* Actions & Play CTA */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            {/* Audio Toggle */}
            <button
              onClick={() => {
                toggleMute();
                playClick();
              }}
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '50%',
                background: 'rgba(255, 255, 255, 0.06)',
                border: '1px solid var(--border-subtle)',
                color: muted ? 'var(--color-text-muted)' : 'var(--color-cyan)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                transition: 'all var(--transition-fast)'
              }}
              aria-label={muted ? 'Unmute Audio' : 'Mute Audio'}
              title={muted ? 'Unmute Audio' : 'Mute Audio'}
            >
              {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
            </button>

            {/* Auth / Play CTA */}
            {isAuthenticated ? (
              <Link to="/player/dashboard" onClick={playClick}>
                <Button variant="cyan" size="sm" icon={Compass}>
                  {t('nav.dashboard', 'Dashboard')}
                </Button>
              </Link>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <Link to="/login" onClick={playClick} className="hide-mobile">
                  <Button variant="ghost" size="sm">
                    {t('nav.login', 'Sign In')}
                  </Button>
                </Link>
                <Link to="/play" onClick={playClick}>
                  <Button variant="cyan" size="sm" icon={Play}>
                    {t('nav.playNow', 'Play Now')}
                  </Button>
                </Link>
              </div>
            )}

            {/* Mobile Menu Toggle */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="mobile-toggle"
              style={{
                background: 'transparent',
                color: '#FFFFFF',
                padding: '0.4rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div
            style={{
              background: 'rgba(8, 11, 24, 0.98)',
              borderBottom: '1px solid var(--border-cyan)',
              padding: '1.5rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '1.25rem'
            }}
          >
            {navLinks.map((link) => (
              <a
                key={link.label}
                href={link.path}
                onClick={handleNavClick}
                style={{
                  color: 'var(--color-text)',
                  fontSize: '1rem',
                  fontWeight: 600,
                  textTransform: 'uppercase',
                  padding: '0.5rem 0',
                  borderBottom: '1px solid var(--border-subtle)'
                }}
              >
                {link.label}
              </a>
            ))}
            {!isAuthenticated && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '0.5rem' }}>
                <Link to="/login" onClick={handleNavClick}>
                  <Button variant="secondary" fullWidth>
                    {t('auth.signIn', 'Sign In')}
                  </Button>
                </Link>
                <Link to="/register" onClick={handleNavClick}>
                  <Button variant="gold" fullWidth>
                    {t('auth.createAccount', 'Create Account')}
                  </Button>
                </Link>
              </div>
            )}
          </div>
        )}
      </header>

      {/* Main Outlet */}
      <main id="main-content" tabIndex={-1} style={{ flex: 1 }}>
        <Outlet />
      </main>

      {/* Minimal Game Footer */}
      <footer
        style={{
          background: 'var(--bg-secondary)',
          borderTop: '1px solid var(--border-subtle)',
          padding: '1.25rem 0'
        }}
      >
        <div
          className="app-container"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.85rem',
            fontSize: '0.78rem',
            color: 'var(--color-text-dim)'
          }}
        >
          <span>
            {branding?.white_label_enabled && branding?.footer_text
              ? branding.footer_text
              : `© ${new Date().getFullYear()} AERVYN: Echoes of Time`}
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1.1rem', flexWrap: 'wrap' }}>
            <Link to="/play" style={{ color: 'var(--color-cyan)' }}>Play Game</Link>
            <Link to="/privacy" style={{ color: 'inherit' }}>Privacy</Link>
            <Link to="/terms" style={{ color: 'inherit' }}>Terms</Link>
            <Link to="/admin/login" style={{ color: 'inherit' }}>Admin</Link>
          </div>
        </div>
      </footer>

      {/* Responsive Style Overrides */}
      <style>{`
        @media (min-width: 900px) {
          .desktop-nav {
            display: flex !important;
          }
          .mobile-toggle {
            display: none !important;
          }
        }
        @media (max-width: 600px) {
          .hide-mobile {
            display: none !important;
          }
        }
      `}</style>
    </div>
  );
}
