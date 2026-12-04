import { Globe } from 'lucide-react';
import { useI18n } from '../../context/I18nContext';

/**
 * Compact, keyboard-accessible language switcher widget with native language labels.
 */
export default function LanguageSwitcher({ compact = false, showDirectionBadge = false }) {
  const { language, languages, setLanguage, direction, t } = useI18n();

  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0.4rem',
        padding: compact ? '0.28rem 0.55rem' : '0.4rem 0.7rem',
        borderRadius: 'var(--radius-xs)',
        background: 'rgba(13, 18, 36, 0.85)',
        border: '1px solid var(--border-subtle)',
        color: 'var(--color-text)'
      }}
    >
      <Globe size={14} style={{ color: 'var(--color-cyan)', flexShrink: 0 }} aria-hidden="true" />
      <label className="sr-only" htmlFor="aervyn-language-selector">
        {t('nav.language', 'Language')}
      </label>
      <select
        id="aervyn-language-selector"
        aria-label={t('nav.language', 'Language')}
        value={language}
        onChange={(e) => setLanguage(e.target.value)}
        style={{
          background: 'transparent',
          border: 'none',
          color: 'var(--color-text)',
          fontSize: compact ? '0.78rem' : '0.84rem',
          fontWeight: 600,
          cursor: 'pointer',
          outline: 'none',
          paddingRight: '0.25rem'
        }}
      >
        {languages.map((lang) => (
          <option
            key={lang.code}
            value={lang.code}
            style={{ background: '#0B1022', color: '#E8EDF5' }}
          >
            {lang.nativeName} ({lang.code.toUpperCase()})
          </option>
        ))}
      </select>
      {showDirectionBadge && direction === 'rtl' && (
        <span
          style={{
            fontSize: '0.65rem',
            fontWeight: 700,
            padding: '0.1rem 0.35rem',
            borderRadius: '4px',
            background: 'rgba(245, 185, 66, 0.16)',
            color: 'var(--color-gold)',
            border: '1px solid rgba(245, 185, 66, 0.4)'
          }}
        >
          RTL
        </span>
      )}
    </div>
  );
}
