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
import api from '../../services/api';

/**
 * Executive B2B Sales Presentation Mode (/presentation)
 * 12-Section Guided Sales Walkthrough:
 * INTRO -> PROBLEM/OPPORTUNITY -> PRODUCT -> GAMEPLAY -> TECHNOLOGY -> ADMIN -> COMMERCIAL OPTIONS -> DEMO -> NEXT STEP
 */
export default function BuyerPresentationPage() {
  const { playClick, playPortal } = useAudio();
  const containerRef = useRef(null);
  const sessionIdRef = useRef('pres_' + Math.random().toString(36).substring(2, 10));
  const [currentSlide, setCurrentSlide] = useState(0);
  const [showNotes, setShowNotes] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const slides = [
    {
      id: 'intro',
      title: 'AERVYN: ECHOES OF TIME',
      badge: '01 / AERVYN INTRODUCTION',
      subtitle: 'CHANGE THE PAST. SURVIVE THE PRESENT. DISCOVER THE FUTURE.',
      notes: 'Open with clear positioning: browser-native 3D adventure platform built with React 19, Three.js, React Three Fiber, and Laravel 12 — without exaggerated claims.',
      content: (
        <div>
          <p style={{ fontSize: '1.1rem', lineHeight: 1.7, color: 'var(--color-text-secondary)', marginBottom: '1.5rem' }}>
            A complete browser-based 3D action-adventure game and commercial platform architecture pairing a playable 4-world campaign with player accounts, cloud saves, social challenges, Live Ops, white-label tools, and B2B operations.
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem' }}>
            <div className="glass-panel" style={{ padding: '1.15rem', textAlign: 'center' }}>
              <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--color-cyan)' }}>4 Worlds</div>
              <div style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)' }}>Past, Present, Future & Zero Horizon</div>
            </div>
            <div className="glass-panel" style={{ padding: '1.15rem', textAlign: 'center' }}>
              <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--color-gold)' }}>28 + 14</div>
              <div style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)' }}>Main Steps & Side Quests</div>
            </div>
            <div className="glass-panel" style={{ padding: '1.15rem', textAlign: 'center' }}>
              <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--color-purple)' }}>WebGL 2.0</div>
              <div style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)' }}>Three.js + Laravel 12 Stack</div>
            </div>
          </div>
        </div>
      )
    },
    {
      id: 'problem_opportunity',
      title: 'Adventure + Mystery + Time Travel',
      badge: '02 / PROBLEM & OPPORTUNITY',
      subtitle: 'Zero-Install Browser Delivery Meets Full Operational Infrastructure',
      notes: 'Contrast standalone web prototypes with AERVYN: buyers receive gameplay plus persistent cloud saves, admin moderation, analytics, and white-label controls.',
      content: (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1rem' }}>
          <div className="glass-panel" style={{ padding: '1.1rem', borderLeft: '3px solid #F59E0B' }}>
            <div style={{ fontWeight: 700, color: '#FCD34D', fontSize: '0.88rem', marginBottom: '0.4rem' }}>THE BUYER CHALLENGE</div>
            <p style={{ fontSize: '0.84rem', color: 'var(--color-text-muted)', margin: 0, lineHeight: 1.55 }}>
              Building an interactive 3D browser adventure plus user auth, multi-slot saves, Live Ops, admin tooling, and white-label support from scratch takes substantial engineering cycles.
            </p>
          </div>
          <div className="glass-panel" style={{ padding: '1.1rem', borderLeft: '3px solid var(--color-cyan)' }}>
            <div style={{ fontWeight: 700, color: 'var(--color-cyan)', fontSize: '0.88rem', marginBottom: '0.4rem' }}>THE AERVYN SOLUTION</div>
            <p style={{ fontSize: '0.84rem', color: 'var(--color-text-muted)', margin: 0, lineHeight: 1.55 }}>
              An already-implemented mystery & time-travel 3D product combining campaign storytelling, environmental puzzles, combat, backend APIs, and buyer documentation ready for evaluation.
            </p>
          </div>
        </div>
      )
    },
    {
      id: 'core_experience',
      title: 'Core Game Experience & Player Platform',
      badge: '03 / CORE GAME EXPERIENCE',
      subtitle: 'Launcher, 4-Slot Cloud Saves, Progression & Social Challenges',
      notes: 'Highlight implemented features: Slots 1-3 + NG+ Slot 4, Web Audio 7-bus synthesis, achievements, leaderboards, and mobile virtual HUD.',
      content: (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1.25rem', alignItems: 'center' }}>
          <img
            src="/assets/screenshots/game-launcher.png"
            alt="AERVYN Multi-Slot Game Launcher"
            loading="lazy"
            style={{ width: '100%', borderRadius: '10px', border: '1px solid var(--border-cyan)' }}
          />
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <div className="glass-panel" style={{ padding: '0.85rem' }}>
              <strong style={{ color: '#FFFFFF', fontSize: '0.9rem' }}>Game Launcher & Multi-Slot Cloud Saves</strong>
              <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', margin: '0.25rem 0 0 0' }}>
                Slots 1–3 campaign persistence, optimistic concurrency (`409` protection), crash recovery, and Slot 4 New Game+ isolation.
              </p>
            </div>
            <div className="glass-panel" style={{ padding: '0.85rem' }}>
              <strong style={{ color: '#FFFFFF', fontSize: '0.9rem' }}>Player Portal, Achievements & Social Hub</strong>
              <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', margin: '0.25rem 0 0 0' }}>
                Player statistics, achievements, global leaderboards, friends, async challenges, and mobile touch controls (`360px`–`1920px`).
              </p>
            </div>
          </div>
        </div>
      )
    },
    {
      id: 'worlds',
      title: 'Worlds: Four Distinct Chronological Eras',
      badge: '04 / WORLDS',
      subtitle: 'Actual Implemented 3D Environments & Procedural Atmospheres',
      notes: 'Show real screenshots captured directly from the 4 implemented campaign scenes.',
      content: (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.9rem' }}>
          {[
            { name: 'World 1: The Lost Kingdom', era: 'Past (-840)', img: '/assets/screenshots/world-1-lost-kingdom.png', desc: 'Ancient ruins, waterfall cove, runic dials, 10 campaign steps.' },
            { name: 'World 2: The Broken Present', era: 'Present (2026)', img: '/assets/screenshots/world-2-broken-present.png', desc: 'Collapsed city transit, hazard arcs, security drones, circuit hubs.' },
            { name: 'World 3: The Fractured Future', era: 'Future (2480)', img: '/assets/screenshots/world-3-fractured-future.png', desc: 'Cyber sky platforms, laser barriers, frequency nodes, Chronarch encounter.' },
            { name: 'Final Chapter: The Last Timeline', era: 'Zero Horizon', img: '/assets/screenshots/world-final-last-timeline.png', desc: 'Synchronization Matrix, Primordial Core & Dual Narrative Endings.' }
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
      id: 'story_timeline',
      title: 'Story & Timeline System',
      badge: '05 / STORY & TIMELINE SYSTEM',
      subtitle: 'NPC Dialogue Trees, Codex Journal, Branching Flags & Dual Endings',
      notes: 'Note server-side ending flag validation (FIX-02) protecting ending integrity and v1.2 modular content expansion hooks.',
      content: (
        <div>
          <p style={{ fontSize: '1rem', lineHeight: 1.65, color: 'var(--color-text-secondary)', marginBottom: '1.15rem' }}>
            28 campaign steps guided by Archivist Eloria, Survivor Kael, Witness Orion, and Chronologist Aethel, culminating at The Zero Horizon with two validated campaign endings and Codex lore persistence.
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '1rem' }}>
            <div className="glass-panel" style={{ padding: '1rem', borderLeft: '3px solid var(--color-cyan)' }}>
              <div style={{ fontWeight: 700, color: 'var(--color-cyan)', fontSize: '0.9rem' }}>ENDING A: TIMELINE RESTORED</div>
              <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', margin: '0.3rem 0 0 0' }}>
                Stabilize linear history and seal temporal rifts across collapsed epochs.
              </p>
            </div>
            <div className="glass-panel" style={{ padding: '1rem', borderLeft: '3px solid var(--color-gold)' }}>
              <div style={{ fontWeight: 700, color: 'var(--color-gold)', fontSize: '0.9rem' }}>ENDING B: TIMELINE FRACTURED</div>
              <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', margin: '0.3rem 0 0 0' }}>
                Embrace divergent timeline branching and unlock New Game+ Slot 4 replay.
              </p>
            </div>
          </div>
        </div>
      )
    },
    {
      id: 'combat_puzzle_exploration',
      title: 'Combat, Puzzles & Exploration',
      badge: '06 / COMBAT, PUZZLE & EXPLORATION',
      subtitle: 'Temporal Abilities, Telegraphed Boss AI, Side Missions & Collectibles',
      notes: 'All mechanics execute client-side in Three.js with server-verified XP/progress rewards.',
      content: (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '0.9rem' }}>
          {[
            { title: 'Combat & Boss Encounter', text: 'Light/heavy combos, parrying, enemy archetypes, and multi-phase Chronarch encounter.' },
            { title: 'Chrono Abilities', text: 'Time Pulse, Chrono Dash, Chronostasis freeze, Temporal Rewind, Reality Anchor, Phase Shift.' },
            { title: 'Environmental Puzzles', text: 'Runic alignment dials, electrified city circuit hubs, and quantum frequency nodes.' },
            { title: 'Side Quests & Secrets', text: '14 non-linear side missions, 22 collectibles, 8 secret triggers, and Boss Trials.' }
          ].map((item) => (
            <div key={item.title} className="glass-panel" style={{ padding: '1rem' }}>
              <h4 style={{ color: 'var(--color-cyan)', margin: '0 0 0.35rem 0', fontSize: '0.94rem' }}>{item.title}</h4>
              <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', margin: 0, lineHeight: 1.5 }}>{item.text}</p>
            </div>
          ))}
        </div>
      )
    },
    {
      id: 'admin',
      title: 'Admin Platform & Sales CRM',
      badge: '07 / ADMIN PLATFORM',
      subtitle: 'Sanctum Role-Protected Back-Office & Commercial Operations',
      notes: 'Clarify Presentation Mode is read-only; live mutations require authenticated /admin access and audit logging.',
      content: (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '0.65rem' }}>
          {[
            'Dashboard Telemetry',
            'Player Moderation',
            'Worlds & Missions',
            'Side Quests & Replay',
            'Live Ops & Seasons',
            'v1.2 Expansion Modules',
            'B2B Lead CRM & Scoring',
            'Proposals & Estimates',
            'Buyer Demo Access Links',
            'Commercial Licensing',
            'White-Label Branding',
            'Admin Audit Logs'
          ].map((mod) => (
            <div key={mod} style={{ padding: '0.65rem 0.85rem', background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border-subtle)', borderRadius: '6px', fontSize: '0.82rem', color: '#FFFFFF' }}>
              ✓ {mod}
            </div>
          ))}
        </div>
      )
    },
    {
      id: 'tech',
      title: 'Technology Architecture',
      badge: '08 / TECHNOLOGY ARCHITECTURE',
      subtitle: 'React 19 + Vite + Three.js/R3F + Laravel 12 + 68-Table MySQL Schema',
      notes: 'Monolithic API + modular SPA (not microservices). Tested locally with 146 PHPUnit tests and 2,975-module Vite build.',
      content: (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '1rem' }}>
          <div className="glass-panel" style={{ padding: '1rem' }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--color-cyan)', fontWeight: 700 }}>FRONTEND LAYER</div>
            <div style={{ fontSize: '1rem', fontWeight: 700, color: '#FFFFFF', marginTop: '0.2rem' }}>React 19 + Vite 8</div>
            <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginTop: '0.35rem' }}>Code-split SPA, responsive portals (`360px`–`1920px`), accessible focus navigation.</p>
          </div>
          <div className="glass-panel" style={{ padding: '1rem' }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--color-gold)', fontWeight: 700 }}>3D GAME LAYER</div>
            <div style={{ fontSize: '1rem', fontWeight: 700, color: '#FFFFFF', marginTop: '0.2rem' }}>Three.js + R3F + Drei + GSAP</div>
            <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginTop: '0.35rem' }}>Adaptive quality presets, GPU resource disposal, Web Audio procedural synthesizer.</p>
          </div>
          <div className="glass-panel" style={{ padding: '1rem' }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--color-purple)', fontWeight: 700 }}>BACKEND API</div>
            <div style={{ fontSize: '1rem', fontWeight: 700, color: '#FFFFFF', marginTop: '0.2rem' }}>Laravel 12 + Sanctum</div>
            <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginTop: '0.35rem' }}>Controllers, RBAC policies, rate limiting, and audit trail logging.</p>
          </div>
          <div className="glass-panel" style={{ padding: '1rem' }}>
            <div style={{ fontSize: '0.75rem', color: '#10B981', fontWeight: 700 }}>PERSISTENCE & QA</div>
            <div style={{ fontSize: '1rem', fontWeight: 700, color: '#FFFFFF', marginTop: '0.2rem' }}>68-Table MySQL + PHPUnit</div>
            <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginTop: '0.35rem' }}>28 incremental migrations and automated PHPUnit feature test verification.</p>
          </div>
        </div>
      )
    },
    {
      id: 'white_label',
      title: 'White-Label Capability',
      badge: '09 / WHITE-LABEL CAPABILITY',
      subtitle: 'Configurable Brand Presentation Without Modifying Core Protected Systems',
      notes: 'State clearly: security, authentication, server configuration, and protected infrastructure remain controlled by underlying architecture.',
      content: (
        <div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
            <div className="glass-panel" style={{ padding: '1rem', borderLeft: '3px solid var(--color-cyan)' }}>
              <div style={{ fontSize: '0.8rem', color: 'var(--color-cyan)', fontWeight: 700 }}>BRANDING CONFIGURATION</div>
              <ul style={{ margin: '0.5rem 0 0 1rem', padding: 0, fontSize: '0.82rem', color: 'var(--color-text-secondary)', lineHeight: 1.6 }}>
                <li>Custom Product Title, Tagline &amp; Intro Copy</li>
                <li>Custom Logo, Favicon &amp; Factory Reset</li>
                <li>CSS Color Palette Tokens &amp; Feature Flags</li>
              </ul>
            </div>
            <div className="glass-panel" style={{ padding: '1rem', borderLeft: '3px solid var(--color-gold)' }}>
              <div style={{ fontSize: '0.8rem', color: 'var(--color-gold)', fontWeight: 700 }}>SCOPED CUSTOMIZATION</div>
              <ul style={{ margin: '0.5rem 0 0 1rem', padding: 0, fontSize: '0.82rem', color: 'var(--color-text-secondary)', lineHeight: 1.6 }}>
                <li>Additional Worlds / Characters / Missions</li>
                <li>Localization &amp; Subtitles</li>
                <li>Separately Agreed Custom Integrations</li>
              </ul>
            </div>
          </div>
          <p style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)', margin: 0 }}>
            Security, authentication, server configuration, and protected infrastructure settings remain controlled by the underlying application architecture.
          </p>
        </div>
      )
    },
    {
      id: 'commercial_options',
      title: 'Commercial Options & Licensing Clarity',
      badge: '10 / COMMERCIAL OPTIONS',
      subtitle: 'Source Code, License, IP Ownership, White-Label & Support Clearly Separated',
      notes: 'Never imply automatic IP/ownership transfer or third-party GSAP exemptions; terms depend on signed contract.',
      content: (
        <div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '0.85rem', marginBottom: '1rem' }}>
            {[
              { tier: 'Core Source', note: 'Game + backend/frontend source + docs (per contract)' },
              { tier: 'Commercial License', note: 'Agreed deployment & usage rights under license terms' },
              { tier: 'White-Label', note: 'Brand customization + deployment configuration' },
              { tier: 'Custom Development', note: 'Additional worlds/features by separate scope' }
            ].map((pkg) => (
              <div key={pkg.tier} className="glass-panel" style={{ padding: '1rem', borderTop: '3px solid var(--color-cyan)' }}>
                <div style={{ fontWeight: 700, color: '#FFFFFF', fontSize: '0.88rem' }}>{pkg.tier}</div>
                <div style={{ fontSize: '0.76rem', color: 'var(--color-text-muted)', marginTop: '0.35rem' }}>{pkg.note}</div>
              </div>
            ))}
          </div>
          <p style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)', textAlign: 'center', margin: 0 }}>
            Source code delivery, software license, IP ownership, white-label, and support are separate commercial terms defined by signed contract.
          </p>
        </div>
      )
    },
    {
      id: 'handover',
      title: 'Buyer Handover Process',
      badge: '11 / BUYER HANDOVER',
      subtitle: 'Agreement → Settlement → Clean Package → Install Verification → Acceptance → Support',
      notes: 'Clean PKZIP archive ships with HANDOVER_MANIFEST.md, SHA-256 CHECKSUMS.txt, 21+ buyer docs, and clean installation test checklist.',
      content: (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.75rem' }}>
          {[
            '1. Commercial Agreement',
            '2. Payment Confirmation',
            '3. Clean Package & Checksums',
            '4. Buyer Installation',
            '5. Configuration & QA',
            '6. Acceptance & Support'
          ].map((step) => (
            <div key={step} className="glass-panel" style={{ padding: '0.9rem', fontSize: '0.84rem', fontWeight: 700, color: '#FFFFFF' }}>
              {step}
            </div>
          ))}
        </div>
      )
    },
    {
      id: 'next_step',
      title: 'Interactive Demo & Commercial Next Step',
      badge: '12 / DEMO & CONTACT CTA',
      subtitle: 'Evaluate the Sandboxed 3D Slice or Submit Structured Requirements',
      notes: 'Invite evaluator directly into /demo, /buyer-demo requirements checker, or /#inquiry qualification form.',
      content: (
        <div style={{ textAlign: 'center' }}>
          <p style={{ fontSize: '1rem', color: 'var(--color-text-secondary)', lineHeight: 1.65, maxWidth: '680px', margin: '0 auto 1.5rem auto' }}>
            Launch the isolated WebGL evaluation slice, complete the Buyer Requirements & Scope Checker in the Buyer Demo Room, or submit a structured commercial inquiry to schedule next steps.
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            <Link to="/demo" onClick={() => { playPortal(); playClick(); }}>
              <Button variant="cyan" size="lg" icon={Play}>Launch Game Demo</Button>
            </Link>
            <Link to="/buyer-demo" onClick={playClick}>
              <Button variant="outline" size="lg" icon={Video}>Buyer Demo Room</Button>
            </Link>
            <Link to="/#inquiry" onClick={playClick}>
              <Button variant="ghost" size="lg" icon={Mail}>Request Commercial Proposal</Button>
            </Link>
            <Link to="/brochure" onClick={playClick}>
              <Button variant="ghost" size="lg" icon={FileText}>Printable Brochure</Button>
            </Link>
          </div>
        </div>
      )
    }
  ];

  useEffect(() => {
    const active = slides[currentSlide];
    if (!active) return;
    api.post('/buyer-demo/session/ping', {
      session_id: sessionIdRef.current,
      token: sessionStorage.getItem('aervyn_buyer_demo_token') || null,
      section_id: `presentation_${active.id}`,
      completed: currentSlide === slides.length - 1,
    }).catch(() => {});
  }, [currentSlide]);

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
