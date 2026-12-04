import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Shield, FileText, Cookie, Clock, Trash2, AlertTriangle, ArrowRight } from 'lucide-react';
import api from '../../services/api';
import Logo from '../../components/common/Logo';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';

const TAB_SECTIONS = [
  {
    key: 'privacy_policy',
    path: '/privacy',
    label: 'Privacy Policy',
    icon: Shield,
    details: [
      {
        heading: '1. Data We Collect & Purpose',
        body: 'Account registration collects display name, email address, and salted bcrypt password hashes strictly for authentication, cloud save ownership, and account security. Gameplay state records campaign worlds, save slots (1-4 & NG+), checkpoints, achievements, collectibles, and optional social connections.'
      },
      {
        heading: '2. Analytics, Telemetry & Support Privacy',
        body: 'Essential security/save-integrity events (login, registration, cloud save state) protect account stability. Optional gameplay telemetry can be controlled in your Privacy Center. Support tickets and attachments are stored outside public web roots and strip internal staff notes from player responses.'
      },
      {
        heading: '3. Commercial Inquiries & Demo Isolation',
        body: 'Commercial buyer inquiries are restricted to authorized commercial/admin staff and are never shared with public players. Public /demo experiences serve isolated sample telemetry with zero production user records.'
      }
    ]
  },
  {
    key: 'terms_of_service',
    path: '/terms',
    label: 'Terms of Service',
    icon: FileText,
    details: [
      {
        heading: '1. Account & Fair Play Rules',
        body: 'Players must keep credentials secure and refrain from client-side progression tampering, unauthorized API scraping, or harassing other users in social challenges.'
      },
      {
        heading: '2. Virtual Progression & Chrono Tokens',
        body: 'In-game XP, achievements, collectibles, and Live Ops Chrono Tokens carry zero monetary value, cannot be traded for real-world currency, and do not constitute gambling or randomized paid loot boxes.'
      },
      {
        heading: '3. Service Availability & Licensing',
        body: 'Scheduled maintenance windows return a non-destructive 503 notice preserving saved database progress. Commercial source/white-label deployment is governed separately by executed buyer agreements.'
      }
    ]
  },
  {
    key: 'cookie_policy',
    path: '/cookies',
    label: 'Cookie & Storage Policy',
    icon: Cookie,
    details: [
      {
        heading: '1. Essential Browser Storage Only',
        body: 'AERVYN uses browser localStorage keys (aervyn_token, aervyn_user, audio mute state, optional buyer demo session ID) to authenticate Sanctum API requests and retain local UI preferences. Optional CSRF cookies apply only if stateful cookie auth is enabled by the host.'
      },
      {
        heading: '2. No Third-Party Ad-Tech Trackers',
        body: 'No third-party advertising cookies, retargeting pixels, or cross-site ad networks are bundled in the platform build.'
      }
    ]
  },
  {
    key: 'data_retention',
    path: '/privacy#retention',
    label: 'Retention & Deletion',
    icon: Clock,
    details: [
      {
        heading: '1. Retention Windows & Cleanup',
        body: 'Personal data export files expire automatically after 72 hours. Expired Sanctum tokens and stale sessions prune after 30 days. Temporary demo records have configurable 90-day policies, while telemetry may be unlinked from user IDs after 365 days.'
      },
      {
        heading: '2. Scheduled Account Deletion (14-Day Grace Window)',
        body: 'Verified deletion requests enter a 14-day cancellation window. Once executed, Slots 1-4 progress, missions, inventory, achievements, collectibles, story endings, friendships, and leaderboard rankings are permanently erased; operational/audit records are anonymized.'
      }
    ]
  }
];

export default function LegalPoliciesPage() {
  const location = useLocation();
  const [policyMeta, setPolicyMeta] = useState(null);
  const [manualTab, setManualTab] = useState(null);

  const routeTab = location.pathname === '/terms'
    ? 'terms_of_service'
    : location.pathname === '/cookies'
      ? 'cookie_policy'
      : 'privacy_policy';
  const activeKey = manualTab || routeTab;

  useEffect(() => {
    api.get('/privacy/policies').then((res) => {
      if (res.data?.success) setPolicyMeta(res.data);
    }).catch(() => {});
  }, []);

  const current = TAB_SECTIONS.find((s) => s.key === activeKey) || TAB_SECTIONS[0];

  return (
    <div className="app-container" style={{ padding: '3rem 1.25rem 5rem 1.25rem', maxWidth: '980px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '2rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <Logo size="sm" linkTo="/" showTagline={false} />
          <div>
            <Badge variant="gold" size="sm">DRAFT — LEGAL REVIEW REQUIRED</Badge>
            <h1 style={{ fontSize: '1.75rem', color: '#FFFFFF', marginTop: '0.4rem' }}>
              Privacy, Terms & Data Governance
            </h1>
          </div>
        </div>
        <Link to="/player/privacy" style={{ color: 'var(--color-cyan)', fontSize: '0.85rem', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
          <span>Player Privacy Center</span>
          <ArrowRight size={15} />
        </Link>
      </div>

      <Card style={{ marginBottom: '1.5rem', borderColor: 'rgba(245, 185, 66, 0.45)', background: 'rgba(245, 185, 66, 0.06)' }} hover={false}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem' }}>
          <AlertTriangle size={18} style={{ color: '#F5B942', flexShrink: 0, marginTop: '2px' }} />
          <div style={{ fontSize: '0.84rem', color: '#E2E8F0', lineHeight: 1.55 }}>
            <strong>Draft Notice:</strong>{' '}
            {policyMeta?.legal_notice || 'These policy texts describe actual implemented AERVYN system behavior and are provided as operational drafts requiring qualified legal review prior to commercial publication.'}
          </div>
        </div>
      </Card>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', marginBottom: '1.75rem' }}>
        {TAB_SECTIONS.map((tab) => {
          const Icon = tab.icon;
          const active = tab.key === activeKey;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setManualTab(tab.key)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
                padding: '0.6rem 1rem',
                borderRadius: '8px',
                border: active ? '1px solid var(--color-cyan)' : '1px solid var(--border-subtle)',
                background: active ? 'rgba(0, 217, 255, 0.14)' : 'rgba(17, 23, 43, 0.7)',
                color: active ? '#00D9FF' : '#94A3B8',
                fontWeight: 600,
                fontSize: '0.84rem',
                cursor: 'pointer'
              }}
            >
              <Icon size={15} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      <Card hover={false} style={{ padding: '2rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '1rem', flexWrap: 'wrap', gap: '0.75rem' }}>
          <h2 style={{ fontSize: '1.3rem', color: '#FFFFFF' }}>{current.label}</h2>
          <Badge variant="cyan" size="sm">Version {policyMeta?.versions?.privacy_policy || '1.0.0-draft'}</Badge>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.4rem' }}>
          {current.details.map((sec) => (
            <div key={sec.heading}>
              <h3 style={{ fontSize: '0.98rem', color: '#00D9FF', marginBottom: '0.4rem' }}>{sec.heading}</h3>
              <p style={{ fontSize: '0.88rem', color: '#CBD5E1', lineHeight: 1.65 }}>{sec.body}</p>
            </div>
          ))}
        </div>

        <div style={{ marginTop: '2rem', paddingTop: '1.25rem', borderTop: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem', fontSize: '0.8rem', color: '#94A3B8' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
            <Trash2 size={14} style={{ color: '#F87171' }} />
            <span>Authenticated players can export personal JSON data or request deletion anytime in the Player Privacy Center.</span>
          </span>
          <Link to="/register" style={{ color: 'var(--color-gold)', fontWeight: 600 }}>Create Account</Link>
        </div>
      </Card>
    </div>
  );
}
