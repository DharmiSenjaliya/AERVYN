import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  X,
  Play,
  Mail,
  FileText,
  Maximize2,
  Minimize2,
  StickyNote,
  Video
} from 'lucide-react';
import Logo from '../../components/common/Logo';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import { useAudio } from '../../context/AudioContext';

/**
 * Executive Buyer Presentation Mode (/presentation)
 * 10-Section B2B Guided Walkthrough with keyboard navigation, fullscreen layout,
 * mobile controls, progress bar, optional presenter notes, and safe read-only boundaries.
 */
export default function BuyerPresentationPage() {
  const { playClick, playPortal } = useAudio();
  const containerRef = useRef(null);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [showNotes, setShowNotes] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const slides = [
    {
      id: 'intro',
      title: 'AERVYN: ECHOES OF TIME',
      badge: '01 / AERVYN INTRODUCTION',
      subtitle: 'CHANGE THE PAST. SURVIVE THE PRESENT. DISCOVER THE FUTURE.',
      notes: 'Open with live browser capability: zero installation required, standard WebGL 2.0 execution, and full source-code ownership for B2B buyers.',
      content: (
        <div>
          <p style={{ fontSize: '1.12rem', lineHeight: 1.7, color: 'var(--color-text-secondary)', marginBottom: '1.5rem' }}>
            A turnkey, single-player 3D action-adventure web game combining exploration, environmental puzzles, real-time combat, and branching temporal storytelling across four distinct eras.
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem' }}>
            <div className="glass-panel" style={{ padding: '1.15rem', textAlign: 'center' }}>
              <div style={{ fontSize: '1.7rem', fontWeight: 800, color: 'var(--color-cyan)' }}>4 Worlds</div>
              <div style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)' }}>Past, Present, Future & Zero Horizon</div>
            </div>
            <div className="glass-panel" style={{ padding: '1.15rem', textAlign: 'center' }}>
              <div style={{ fontSize: '1.7rem', fontWeight: 800, color: 'var(--color-gold)' }}>28 + 14</div>
              <div style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)' }}>Main Steps & Side Quests</div>
            </div>
            <div className="glass-panel" style={{ padding: '1.15rem', textAlign: 'center' }}>
              <div style={{ fontSize: '1.7rem', fontWeight: 800, color: 'var(--color-purple)' }}>100% Web</div>
              <div style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)' }}>Browser-Native Three.js + Laravel 12</div>
            </div>
          </div>
        </div>
      )
    },
    {
      id: 'story',
      title: 'Story Overview & Dual Endings',
      badge: '02 / STORY OVERVIEW',
      subtitle: 'The Splintering of the Spacetime Continuum',
      notes: 'Highlight the narrative arc: 28 main campaign steps, 5 original NPCs with interactive dialogue trees, Codex Journal, and two distinct endings at the Zero Horizon.',
      content: (
        <div>
          <p style={{ fontSize: '1.05rem', lineHeight: 1.7, color: 'var(--color-text-secondary)', marginBottom: '1.25rem' }}>
            When the ancient <strong>Chrono Keystone</strong> fractures, linear time splits into unstable epochs. Guided by Archivist Eloria, Survivor Kael, Witness Orion, and Chronologist Aethel, players battle anomalies, unlock temporal abilities, and confront <strong>The Chronarch</strong>.
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem' }}>
            <div className="glass-panel" style={{ padding: '1rem', borderLeft: '3px solid var(--color-cyan)' }}>
              <div style={{ fontWeight: 700, color: 'var(--color-cyan)', fontSize: '0.92rem' }}>ENDING A: TIMELINE RESTORED</div>
              <p style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)', margin: '0.35rem 0 0 0' }}>
                Stabilize linear history and seal temporal rifts across all fractured realities.
              </p>
            </div>
            <div className="glass-panel" style={{ padding: '1rem', borderLeft: '3px solid var(--color-gold)' }}>
              <div style={{ fontWeight: 700, color: 'var(--color-gold)', fontSize: '0.92rem' }}>ENDING B: TIMELINE FRACTURED</div>
              <p style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)', margin: '0.35rem 0 0 0' }}>
                Accept divergent branching possibilities and open the continuum to New Game+.
              </p>
            </div>
          </div>
        </div>
      )
    },
    {
      id: 'worlds',
      title: 'World Showcase: Four Chronological Eras',
      badge: '03 / WORLD SHOWCASE',
      subtitle: 'Distinct Lighting, Shaders, Weather & Environmental Mechanics',
      notes: 'Point out that each world uses real-time procedural WebGL geometry and weather (mist, rain, temporal storm, cosmic dust) with captured live engine screenshots.',
      content: (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.9rem' }}>
          {[
            { name: 'World 1: Lost Kingdom', era: 'Past (-840)', img: '/assets/screenshots/world-1-lost-kingdom.png', desc: 'Ancient ruins, waterfall cove, runic dials, 10 campaign steps.' },
            { name: 'World 2: Broken Present', era: 'Present (2026)', img: '/assets/screenshots/world-2-broken-present.png', desc: 'Flooded highways, electrical arcs, security drones, Time Core.' },
            { name: 'World 3: Fractured Future', era: 'Future (2480)', img: '/assets/screenshots/world-3-fractured-future.png', desc: 'Floating islands, Time Labyrinth, Research Spire, Chronarch Boss.' },
            { name: 'Final Chapter: Last Timeline', era: 'Zero Horizon', img: '/assets/screenshots/world-final-last-timeline.png', desc: 'Synchronization Matrix, Primordial Core & Dual Endings.' }
          ].map((w) => (
            <div key={w.name} className="glass-panel" style={{ overflow: 'hidden', padding: 0 }}>
              <img src={w.img} alt={w.name} loading="lazy" style={{ width: '100%', aspectRatio: '16/9', objectFit: 'cover', display: 'block' }} />
              <div style={{ padding: '0.75rem' }}>
                <div style={{ fontSize: '0.7rem', color: 'var(--color-cyan)', fontWeight: 700 }}>{w.era}</div>
                <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#FFFFFF', margin: '0.15rem 0' }}>{w.name}</div>
                <p style={{ fontSize: '0.76rem', color: 'var(--color-text-muted)', margin: 0, lineHeight: 1.4 }}>{w.desc}</p>
              </div>
            </div>
          ))}
        </div>
      )
    },
    {
      id: 'gameplay',
      title: 'Playable Gameplay Systems & Replayability',
      badge: '04 / GAMEPLAY SYSTEMS',
      subtitle: 'Combat, Chrono Abilities, Side Quests, Collectibles & New Game+',
      notes: 'Emphasize depth: 9 unlockable temporal abilities, multi-phase boss AI, 14 side quests, 22 collectibles, 8 environmental secrets, boss trials, and Slot 4 New Game+.',
      content: (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '0.9rem' }}>
          {[
            { title: 'Combat & Boss AI', text: 'Light/heavy combos, parrying, enemy archetypes, and 3-phase telegraphed Chronarch boss battle.' },
            { title: 'Temporal Abilities', text: 'Time Pulse, Chrono Dash, Chronostasis freeze, Temporal Rewind, Reality Anchor, and Phase Shift.' },
            { title: 'Side Quests & Secrets', text: '14 non-linear side missions, 22 3D collectibles, and 8 hidden environmental secret triggers.' },
            { title: 'Replay & New Game+', text: 'Mission replay, Standard & Hardcore Boss Trials, speedrun challenges, and Slot 4 NG+ (+35% scaling).' }
          ].map((item) => (
            <div key={item.title} className="glass-panel" style={{ padding: '1rem' }}>
              <h4 style={{ color: 'var(--color-cyan)', margin: '0 0 0.35rem 0', fontSize: '0.95rem' }}>{item.title}</h4>
              <p style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)', margin: 0, lineHeight: 1.5 }}>{item.text}</p>
            </div>
          ))}
        </div>
      )
    },
    {
      id: 'player',
      title: 'Player Experience, Launcher & Cloud Saves',
      badge: '05 / PLAYER EXPERIENCE',
      subtitle: 'Seamless Onboarding, 4-Slot Cloud Progress & Social Community',
      notes: 'Note the multi-slot cloud save architecture (Slots 1-3 + NG+ Slot 4), interactive launcher, Web Audio 7-bus mixer, and mobile touch controls.',
      content: (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1.25rem', alignItems: 'center' }}>
          <img
            src="/assets/screenshots/game-launcher.png"
            alt="AERVYN Premium Game Launcher"
            loading="lazy"
            style={{ width: '100%', borderRadius: '10px', border: '1px solid var(--border-cyan)' }}
          />
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <div className="glass-panel" style={{ padding: '0.85rem' }}>
              <strong style={{ color: '#FFFFFF', fontSize: '0.9rem' }}>Premium Game Launcher & Cloud Slots</strong>
              <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', margin: '0.25rem 0 0 0' }}>
                Resume exact world checkpoints across devices with automatic background sync and manual Save Slots 1-3 + Slot 4 NG+.
              </p>
            </div>
            <div className="glass-panel" style={{ padding: '0.85rem' }}>
              <strong style={{ color: '#FFFFFF', fontSize: '0.9rem' }}>Portal, Achievements & Social Hub</strong>
              <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', margin: '0.25rem 0 0 0' }}>
                37 server-verified achievements, player telemetry stats, world completion percentages, leaderboards, friends, and challenge duels.
              </p>
            </div>
          </div>
        </div>
      )
    },
    {
      id: 'admin',
      title: 'Enterprise Admin Dashboard & Lead CRM',
      badge: '06 / ADMIN DASHBOARD',
      subtitle: 'Read-Only Walkthrough Summary (No Production Mutations Here)',
      notes: 'Clarify to buyers that Presentation Mode is strictly read-only; live administrative mutations require authenticated /admin credentials.',
      content: (
        <div>
          <p style={{ fontSize: '0.98rem', color: 'var(--color-text-secondary)', marginBottom: '1rem' }}>
            Publishers manage the live game platform through a role-protected Admin Suite backed by Sanctum authentication and activity audit logs.
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '0.65rem' }}>
            {[
              'Dashboard Telemetry',
              'Player Moderation',
              'Worlds & Missions Editor',
              'Side Quests & Replay CRM',
              'Collectibles & Secrets',
              'Buyer Inquiries & CSV',
              'Buyer Demo Access Links',
              'White-Label Branding',
              'Showcase & Trailer CMS',
              'Social Moderation',
              'Session Analytics',
              'Security Audit Logs'
            ].map((mod) => (
              <div key={mod} style={{ padding: '0.6rem 0.8rem', background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border-subtle)', borderRadius: '6px', fontSize: '0.82rem', color: '#FFFFFF' }}>
                ✓ {mod}
              </div>
            ))}
          </div>
        </div>
      )
    },
    {
      id: 'tech',
      title: 'Technical Architecture & Performance',
      badge: '07 / TECHNICAL ARCHITECTURE',
      subtitle: 'Modern Web Standards with Code-Split Lazy Loading',
      notes: 'Highlight bundle optimization: vendor chunks split React, Three.js, and Icons cleanly so public showcase pages load fast while 3D runtime loads on demand.',
      content: (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '1rem' }}>
          <div className="glass-panel" style={{ padding: '1rem' }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--color-cyan)', fontWeight: 700 }}>FRONTEND ENGINE</div>
            <div style={{ fontSize: '1.05rem', fontWeight: 700, color: '#FFFFFF', marginTop: '0.2rem' }}>React 19 + Vite 8</div>
            <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginTop: '0.35rem' }}>Route-level lazy loading, accessible focus UI, responsive 360px-1920px grid.</p>
          </div>
          <div className="glass-panel" style={{ padding: '1rem' }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--color-gold)', fontWeight: 700 }}>3D WEBGL & AUDIO</div>
            <div style={{ fontSize: '1.05rem', fontWeight: 700, color: '#FFFFFF', marginTop: '0.2rem' }}>Three.js + R3F + WebAudio</div>
            <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginTop: '0.35rem' }}>Hardware-adaptive LOW/MED/HIGH/ULTRA scaling, GPU resource disposal, 7-bus procedural mixer.</p>
          </div>
          <div className="glass-panel" style={{ padding: '1rem' }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--color-purple)', fontWeight: 700 }}>BACKEND API</div>
            <div style={{ fontSize: '1.05rem', fontWeight: 700, color: '#FFFFFF', marginTop: '0.2rem' }}>Laravel 12 + Sanctum</div>
            <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginTop: '0.35rem' }}>Token auth, rate-limited inquiry & auth routes, server-side progression validation.</p>
          </div>
          <div className="glass-panel" style={{ padding: '1rem' }}>
            <div style={{ fontSize: '0.75rem', color: '#10B981', fontWeight: 700 }}>PERSISTENCE & QA</div>
            <div style={{ fontSize: '1.05rem', fontWeight: 700, color: '#FFFFFF', marginTop: '0.2rem' }}>MySQL 8.0+ & PHPUnit</div>
            <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginTop: '0.35rem' }}>Normalized schema, indexed telemetry tables, and automated feature test coverage.</p>
          </div>
        </div>
      )
    },
    {
      id: 'white-label',
      title: 'White-Label Customization Engine',
      badge: '08 / WHITE-LABEL CUSTOMIZATION',
      subtitle: 'Rebrand Public Portal, Launcher & UI Without Modifying Core Gameplay',
      notes: 'Demonstrates safe isolation: buyers can upload custom logos, change product title/tagline/colors, and toggle feature flags right in Admin Branding.',
      content: (
        <div>
          <p style={{ fontSize: '0.98rem', color: 'var(--color-text-secondary)', marginBottom: '1.25rem' }}>
            Visual branding tokens, official assets, public copy, and feature visibility flags are decoupled from 3D world logic via the White-Label Branding & Product CMS layer.
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem' }}>
            <div className="glass-panel" style={{ padding: '1rem', borderLeft: '3px solid var(--color-cyan)' }}>
              <div style={{ fontSize: '0.8rem', color: 'var(--color-cyan)', fontWeight: 700 }}>CONFIGURABLE IN ADMIN CMS</div>
              <ul style={{ margin: '0.5rem 0 0 1rem', padding: 0, fontSize: '0.82rem', color: 'var(--color-text-secondary)', lineHeight: 1.6 }}>
                <li>Custom Product Title, Tagline & Intro Copy</li>
                <li>Logo & Favicon Replacement + Default Reset</li>
                <li>Primary, Secondary & Accent CSS Color Tokens</li>
                <li>Trailer Cut, Package Names & Pricing Display</li>
              </ul>
            </div>
            <div className="glass-panel" style={{ padding: '1rem', borderLeft: '3px solid var(--color-gold)' }}>
              <div style={{ fontSize: '0.8rem', color: 'var(--color-gold)', fontWeight: 700 }}>OPTIONAL CUSTOM COMMISSION</div>
              <ul style={{ margin: '0.5rem 0 0 1rem', padding: 0, fontSize: '0.82rem', color: 'var(--color-text-secondary)', lineHeight: 1.6 }}>
                <li>Custom 3D Architectural Props & Skins</li>
                <li>Enterprise OAuth / SSO Integration</li>
                <li>Custom Multi-Tenant Billing Integrations</li>
                <li>Mobile Store WebView Wrapper Packaging</li>
              </ul>
            </div>
          </div>
        </div>
      )
    },
    {
      id: 'deployment',
      title: 'Deployment & Handover Overview',
      badge: '09 / DEPLOYMENT OVERVIEW',
      subtitle: 'Turnkey Self-Hosted Stack for Linux VPS, Cloud VM, or On-Premise',
      notes: 'Cover system requirements: PHP 8.2+, Composer, MySQL 8.0+, Node.js 20+ for building static Vite bundle, served via Nginx or Apache with SSL.',
      content: (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
          <div className="glass-panel" style={{ padding: '1rem' }}>
            <div style={{ fontWeight: 700, color: '#FFFFFF', marginBottom: '0.35rem' }}>1. Server Prerequisites</div>
            <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', margin: 0, lineHeight: 1.5 }}>
              Standard PHP 8.2+, MySQL 8.0+, Nginx/Apache, and Node.js build environment. No proprietary cloud lock-in.
            </p>
          </div>
          <div className="glass-panel" style={{ padding: '1rem' }}>
            <div style={{ fontWeight: 700, color: '#FFFFFF', marginBottom: '0.35rem' }}>2. Included Deployment Assets</div>
            <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', margin: 0, lineHeight: 1.5 }}>
              Production Nginx/Apache templates, database migrations, seeders, and verification checklists inside <code>DOCUMENTATION/</code>.
            </p>
          </div>
          <div className="glass-panel" style={{ padding: '1rem' }}>
            <div style={{ fontWeight: 700, color: '#FFFFFF', marginBottom: '0.35rem' }}>3. Security Hardening Ready</div>
            <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', margin: 0, lineHeight: 1.5 }}>
              Configured for <code>APP_DEBUG=false</code>, HTTPS CORS whitelisting, Sanctum token lifetimes, and route rate limiting.
            </p>
          </div>
        </div>
      )
    },
    {
      id: 'inquiry',
      title: 'Commercial Packages & Next Steps',
      badge: '10 / COMMERCIAL INQUIRY',
      subtitle: 'Flexible Acquisition, Customization & Deployment Support Options',
      notes: 'Remind buyers pricing is configured/quoted per scope ("CONTACT FOR PRICING") and third-party MIT libraries retain their respective open-source licenses.',
      content: (
        <div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '0.9rem', marginBottom: '1.5rem' }}>
            {[
              { tier: 'Complete Game Source Code', note: 'Frontend, Backend, DB, Admin, Docs — CONTACT FOR PRICING' },
              { tier: 'Game + Customization', note: 'Source + branding/feature adaptations — CONTACT FOR PRICING' },
              { tier: 'White-Label Edition', note: 'Full white-label portal & setup support — CONTACT FOR PRICING' }
            ].map((pkg) => (
              <div key={pkg.tier} className="glass-panel" style={{ padding: '1rem', borderTop: '3px solid var(--color-cyan)' }}>
                <div style={{ fontWeight: 700, color: '#FFFFFF', fontSize: '0.92rem' }}>{pkg.tier}</div>
                <div style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)', marginTop: '0.35rem' }}>{pkg.note}</div>
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            <Link to="/#inquiry" onClick={playClick}>
              <Button variant="cyan" size="lg" icon={Mail}>Submit Commercial Inquiry</Button>
            </Link>
            <Link to="/trailer" onClick={playClick}>
              <Button variant="outline" size="lg" icon={Video}>Watch 3D Trailer</Button>
            </Link>
            <Link to="/brochure" onClick={playClick}>
              <Button variant="ghost" size="lg" icon={FileText}>Printable Brochure</Button>
            </Link>
          </div>
        </div>
      )
    }
  ];

  const current = slides[currentSlide];

  const handleNext = () => {
    playClick();
    if (currentSlide < slides.length - 1) setCurrentSlide((prev) => prev + 1);
  };

  const handlePrev = () => {
    playClick();
    if (currentSlide > 0) setCurrentSlide((prev) => prev - 1);
  };

  const toggleFullscreen = async () => {
    if (!containerRef.current) return;
    try {
      if (!document.fullscreenElement) {
        await containerRef.current.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {}
  };

  useEffect(() => {
    const handleFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    const handleKey = (e) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        setCurrentSlide((prev) => Math.min(slides.length - 1, prev + 1));
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        setCurrentSlide((prev) => Math.max(0, prev - 1));
      } else if (e.key === 'n' || e.key === 'N') {
        setShowNotes((prev) => !prev);
      } else if (e.key === 'f' || e.key === 'F') {
        toggleFullscreen();
      }
    };
    document.addEventListener('fullscreenchange', handleFs);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('fullscreenchange', handleFs);
      window.removeEventListener('keydown', handleKey);
    };
  }, [slides.length]);

  return (
    <div
      ref={containerRef}
      style={{
        minHeight: '100vh',
        backgroundColor: '#040711',
        color: 'var(--color-text)',
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
        overflowX: 'hidden'
      }}
    >
      {/* Top Presentation Bar */}
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '0.75rem',
          padding: '0.85rem 1.25rem',
          background: 'rgba(8, 11, 24, 0.96)',
          borderBottom: '1px solid var(--border-subtle)',
          position: 'relative',
          zIndex: 10
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <Logo size="sm" glow={true} showTagline={false} />
          <span style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', borderLeft: '1px solid var(--border-subtle)', paddingLeft: '0.75rem' }}>
            Buyer Presentation Mode
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '0.82rem', color: 'var(--color-text-secondary)', fontWeight: 700, marginRight: '0.25rem' }}>
            {currentSlide + 1} / {slides.length}
          </span>
          <Button
            variant="ghost"
            size="sm"
            icon={StickyNote}
            onClick={() => { playClick(); setShowNotes((p) => !p); }}
            aria-pressed={showNotes}
            title="Toggle Presenter Notes [N]"
          >
            Notes
          </Button>
          <Button
            variant="ghost"
            size="sm"
            icon={isFullscreen ? Minimize2 : Maximize2}
            onClick={toggleFullscreen}
            title="Toggle Fullscreen [F]"
          >
            {isFullscreen ? 'Window' : 'Fullscreen'}
          </Button>
          <Link to="/" onClick={playClick}>
            <Button variant="secondary" size="sm" icon={X}>
              Exit
            </Button>
          </Link>
        </div>
      </header>

      {/* Progress Bar */}
      <div style={{ width: '100%', height: '4px', background: 'rgba(255,255,255,0.08)' }}>
        <div
          style={{
            width: `${((currentSlide + 1) / slides.length) * 100}%`,
            height: '100%',
            background: 'linear-gradient(90deg, var(--color-cyan), var(--color-purple))',
            transition: 'width 0.3s ease'
          }}
        />
      </div>

      {/* Main Slide Stage */}
      <main
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '1.5rem 1rem',
          position: 'relative'
        }}
      >
        <div
          className="glass-panel"
          style={{
            maxWidth: '1020px',
            width: '100%',
            padding: 'clamp(1.25rem, 3vw, 2.75rem)',
            position: 'relative',
            zIndex: 2,
            boxShadow: '0 0 50px rgba(0, 217, 255, 0.1)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between'
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '0.65rem' }}>
              <Badge variant="cyan" size="sm">{current.badge}</Badge>
              <span style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                {current.subtitle}
              </span>
            </div>

            <h1
              style={{
                fontSize: 'clamp(1.4rem, 3vw, 2.2rem)',
                color: '#FFFFFF',
                fontWeight: 800,
                letterSpacing: '0.03em',
                marginBottom: '1.4rem'
              }}
            >
              {current.title}
            </h1>

            <div>{current.content}</div>
          </div>

          {showNotes && (
            <aside
              aria-label="Presenter Notes"
              style={{
                marginTop: '1.5rem',
                padding: '0.9rem 1rem',
                borderRadius: '8px',
                background: 'rgba(245, 185, 66, 0.08)',
                border: '1px solid rgba(245, 185, 66, 0.35)',
                fontSize: '0.82rem',
                color: '#FDE68A'
              }}
            >
              <strong>Presenter Note:</strong> {current.notes}
            </aside>
          )}

          {/* Slide Dots + Navigation */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginTop: '2rem',
              paddingTop: '1.25rem',
              borderTop: '1px solid var(--border-subtle)',
              flexWrap: 'wrap',
              gap: '1rem'
            }}
          >
            <Button
              variant="outline"
              size="md"
              icon={ChevronLeft}
              disabled={currentSlide === 0}
              onClick={handlePrev}
            >
              Previous
            </Button>

            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', justifyContent: 'center' }} role="tablist" aria-label="Slide selector">
              {slides.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  aria-label={`Go to slide ${idx + 1}: ${s.title}`}
                  aria-selected={idx === currentSlide}
                  onClick={() => { playClick(); setCurrentSlide(idx); }}
                  style={{
                    width: idx === currentSlide ? '22px' : '8px',
                    height: '8px',
                    borderRadius: '999px',
                    background: idx === currentSlide ? 'var(--color-cyan)' : 'rgba(255,255,255,0.2)',
                    transition: 'all 0.2s ease',
                    cursor: 'pointer'
                  }}
                />
              ))}
            </div>

            <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
              <Link to="/demo" onClick={() => { playPortal(); playClick(); }}>
                <Button variant="ghost" size="md" icon={Play}>
                  Try Demo
                </Button>
              </Link>

              {currentSlide < slides.length - 1 ? (
                <Button variant="cyan" size="md" icon={ChevronRight} onClick={handleNext}>
                  Next
                </Button>
              ) : (
                <Link to="/#inquiry" onClick={playClick}>
                  <Button variant="cyan" size="md" icon={Mail}>
                    Inquire Now
                  </Button>
                </Link>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
