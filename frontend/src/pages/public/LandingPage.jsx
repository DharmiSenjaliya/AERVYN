import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Play,
  Compass,
  Sparkles,
  Shield,
  Zap,
  Globe,
  Award,
  ChevronRight,
  ChevronDown,
  ArrowRight,
  Cpu,
  Monitor,
  Package,
  Layers,
  CheckCircle,
  HelpCircle,
  Mail,
  Send,
  Gamepad2,
  ExternalLink,
  ShieldAlert,
  Clock,
  Database,
  Sliders,
  Maximize2,
  X,
  FileText,
  Phone,
  DollarSign,
  BarChart3,
  Users,
  Smartphone,
  Laptop,
  Check,
  Video
} from 'lucide-react';
import Logo from '../../components/common/Logo';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import CinematicTrailerPlayer from '../../game/cinematics/CinematicTrailerPlayer';
import { useAudio } from '../../context/AudioContext';
import { useBranding } from '../../context/BrandingContext';
import { useI18n } from '../../context/I18nContext';
import api from '../../services/api';
import { APP_VERSION } from '../../config/appConfig';

/**
 * Commercial Sales Platform & Product Landing Page
 * Official Commercial Showcase for AERVYN: ECHOES OF TIME
 * 22+ comprehensive B2B sections with buyer demo, presentation deck, interactive screenshot gallery,
 * package matrix, and lead CRM integration.
 */
export default function LandingPage() {
  const { playClick, playPortal } = useAudio();
  const { branding } = useBranding();
  const { t, language } = useI18n();

  // Dynamic Product Content from Admin CMS
  const [content, setContent] = useState({
    hero_title: branding?.product_name || 'AERVYN: ECHOES OF TIME',
    tagline: branding?.tagline || 'CHANGE THE PAST. SURVIVE THE PRESENT. DISCOVER THE FUTURE.',
    intro_text: 'An original, story-driven 3D adventure through fractured timelines. Uncover the mystery of the ancient Chrono Keystone, traverse corrupted eras, solve environmental puzzles, and restore the continuum.',
    overview_heading: 'A High-Performance Web-First 3D Gaming Product',
    overview_text: 'Built from the ground up without heavy external binary bloat, AERVYN pairs a responsive Three.js runtime with a battle-tested Laravel 12 backend to deliver seamless cross-platform performance, instant load times, and an immersive single-player campaign.',
    contact_email: 'sales@aervyn-game.com',
    contact_phone: '+1 (555) 019-2834',
    package_a_name: 'Package A — Game Source',
    package_a_price: 'CONTACT FOR PRICING',
    package_a_desc: 'Complete React + Vite + Three.js frontend, Laravel 12 API backend, 68-table MySQL schema, 4 story worlds, admin suite, and documentation.',
    package_b_name: 'Package B — Commercial License',
    package_b_price: 'CONTACT FOR PRICING',
    package_b_desc: 'Configurable B2B game/platform deployment license and scoped adaptation agreed per signed commercial contract.',
    package_c_name: 'Package C — White-Label',
    package_c_price: 'CONTACT FOR PRICING',
    package_c_desc: 'Brand customization engine, isolated buyer branding settings, deployment templates, and configuration walkthrough.',
    package_d_name: 'Package D — Exclusive Custom Package',
    package_d_price: 'CUSTOM AGREEMENT',
    package_d_desc: 'Custom commercial exclusivity, negotiated IP/source provisions, tailored feature integration, and ongoing SLA defined by contract.',
    trailer_title: 'Cinematic In-Engine 3D Trailer',
    trailer_subtitle: 'Real-time WebGL flythrough rendered directly from the AERVYN 3D engine with procedural Web Audio.',
    trailer_default_cut: 'main',
    gallery_title: 'In-Engine Screenshot Gallery',
    gallery_subtitle: 'Real screenshots captured directly from AERVYN 3D worlds, gameplay HUD, game launcher, and buyer presentation tools.',
    world_1_desc: 'Ancient stone fortresses, overgrown mystic sanctums, and forgotten catacombs where the first Chrono Keystone was forged. Master the ancient runic dial mechanism to unseal the timeline gate.',
    world_2_desc: 'A decaying urban metropolis caught in temporal tremors. Maneuver across collapsed transit corridors, bypass electrified puddles, and rewire corrupted electrical circuit hubs.',
    world_3_desc: 'A neon-lit cybernetic platform suspended high above an energy abyss. Dodge lethal defense barriers, synchronize quantum frequency nodes, and confront The Chronarch.',
    world_4_desc: 'Floating celestial platforms adrift at the convergence of all timelines. Master the Zero Horizon convergence and choose between two branching campaign endings.'
  });

  useEffect(() => {
    api.get('/config/product-content')
      .then(res => {
        const cms = res.data?.content || res.data?.data;
        if (cms) {
          setContent(prev => ({
            ...prev,
            ...cms,
            tagline: cms.hero_tagline || cms.tagline || prev.tagline,
            intro_text: cms.hero_intro || cms.intro_text || prev.intro_text
          }));
        }
      })
      .catch(() => {
        // Fallback to default branding
      });
  }, [branding]);

  // Commercial Inquiry Form State
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    company: '',
    buyer_type: 'game_studio',
    country: '',
    inquiry_type: 'game_purchase',
    interested_package: 'Package A — Game Source',
    project_requirements: '',
    budget_range: '',
    expected_timeline: '1-3 months',
    decision_maker_status: 'decision_maker',
    hosting_preference: 'vps',
    preferred_contact: 'email',
    message: '',
    _hp_trap: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [submitError, setSubmitError] = useState(null);

  // Screenshot Gallery Lightbox State
  const [activeGalleryTab, setActiveGalleryTab] = useState('all');
  const [lightboxIndex, setLightboxIndex] = useState(null);

  // FAQ Accordion State
  const [openFaq, setOpenFaq] = useState(null);

  const toggleFaq = (idx) => {
    setOpenFaq(openFaq === idx ? null : idx);
    playClick();
  };

  const handleInquirySubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError(null);
    setSubmitSuccess(false);

    try {
      await api.post('/inquiries', formData);
      setSubmitSuccess(true);
      setFormData({
        name: '',
        email: '',
        phone: '',
        company: '',
        buyer_type: 'game_studio',
        country: '',
        inquiry_type: 'game_purchase',
        interested_package: 'Package A — Game Source',
        project_requirements: '',
        budget_range: '',
        expected_timeline: '1-3 months',
        decision_maker_status: 'decision_maker',
        hosting_preference: 'vps',
        preferred_contact: 'email',
        message: '',
        _hp_trap: ''
      });
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Failed to submit inquiry. Please try again.';
      setSubmitError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  // 4 Story Worlds
  const worlds = [
    {
      id: 'world-1',
      title: 'World 1: The Lost Kingdom',
      epoch: 'Past Era • Year -840',
      image: '/assets/screenshots/world-1-lost-kingdom.png',
      description: content.world_1_desc,
      gradient: 'linear-gradient(135deg, rgba(22, 140, 255, 0.2), rgba(0, 217, 255, 0.05))',
      border: 'var(--border-cyan)',
      tag: 'Ancient Mystery',
      color: '#00d9ff'
    },
    {
      id: 'world-2',
      title: 'World 2: The Broken Present',
      epoch: 'Current Era • Year 2026',
      image: '/assets/screenshots/world-2-broken-present.png',
      description: content.world_2_desc,
      gradient: 'linear-gradient(135deg, rgba(245, 185, 66, 0.2), rgba(22, 140, 255, 0.05))',
      border: 'var(--border-gold)',
      tag: 'Urban Ruin',
      color: '#f5b942'
    },
    {
      id: 'world-3',
      title: 'World 3: The Fractured Future',
      epoch: 'Future Era • Year 2480',
      image: '/assets/screenshots/world-3-fractured-future.png',
      description: content.world_3_desc,
      gradient: 'linear-gradient(135deg, rgba(112, 71, 255, 0.2), rgba(0, 217, 255, 0.05))',
      border: 'var(--border-purple)',
      tag: 'Cyber Citadel',
      color: '#7047ff'
    },
    {
      id: 'world-4',
      title: 'Final Chapter: The Last Timeline',
      epoch: 'Dimensional Rift • Zero Horizon',
      image: '/assets/screenshots/world-final-last-timeline.png',
      description: content.world_4_desc,
      gradient: 'linear-gradient(135deg, rgba(0, 217, 255, 0.2), rgba(112, 71, 255, 0.05))',
      border: 'var(--border-cyan)',
      tag: 'Final Convergence',
      color: '#38ef7d'
    }
  ];

  // 8 Gameplay Mechanics
  const mechanics = [
    {
      icon: Compass,
      title: 'Third-Person 3D Locomotion',
      description: 'Fluid WASD movement, sprint dash, precise platform jumping, and collision response powered by Three.js vectors.'
    },
    {
      icon: Monitor,
      title: 'Smooth Dynamic Orbit Camera',
      description: 'Cinematic third-person tracking with smooth interpolation, manual mouse orbit, collision clipping avoidance, and zoom presets.'
    },
    {
      icon: Clock,
      title: 'Real-Time Spacetime Shifting',
      description: 'Traverse across ancient, contemporary, and futuristic realities through interactive temporal portals that alter physical terrain.'
    },
    {
      icon: Cpu,
      title: 'Environmental & Spatial Puzzles',
      description: 'Interact with runic stone dials, power circuit junctions, and quantum laser alignment nodes to unlock progression gates.'
    },
    {
      icon: Sparkles,
      title: 'Collectibles & Artifact System',
      description: 'Discover Chrono Shards, temporal keystones, lore logs, and secret codex entries that award player XP and enrich lore.'
    },
    {
      icon: Zap,
      title: 'Telegraphed Boss Confrontation',
      description: 'Epic multi-phase battle against The Chronarch featuring ground shockwaves, summon waves, shield absorption, and vulnerability windows.'
    },
    {
      icon: Award,
      title: 'Persistent Cloud Progression',
      description: 'Automatic checkpoint synchronization with Laravel 12 & MySQL: player levels, XP, unlocked achievements, and mission journals.'
    },
    {
      icon: Globe,
      title: 'Zero-Install Browser Engine',
      description: 'Engineered entirely for standard modern web browsers with WebGL 2.0. No downloads, no emulators, no native launcher required.'
    }
  ];

  // Real In-Engine & Application Screenshot Gallery Items
  const allGalleryItems = [
    {
      id: 'gal_w1',
      group: 'worlds',
      title: 'World 1: The Lost Kingdom',
      subtitle: 'Live WebGL capture: sandstone courtyard, runic dial pedestal, and floating Chrono Shards',
      category: 'World 1',
      image: '/assets/screenshots/world-1-lost-kingdom.png',
      alt: '3D viewport capture of World 1 The Lost Kingdom showing stone temple columns, glowing portal, and collectibles'
    },
    {
      id: 'gal_w2',
      group: 'worlds',
      title: 'World 2: The Broken Present',
      subtitle: 'Live WebGL capture: rain-drenched metropolis, ripple anomaly, and underground Time Core approach',
      category: 'World 2',
      image: '/assets/screenshots/world-2-broken-present.png',
      alt: '3D viewport capture of World 2 The Broken Present showing dark ruined cityscape and luminous blue temporal ripple'
    },
    {
      id: 'gal_w3',
      group: 'worlds',
      title: 'World 3: The Fractured Future',
      subtitle: 'Live WebGL capture: floating sky islands, phase energy bridges, and soaring Research Spire',
      category: 'World 3',
      image: '/assets/screenshots/world-3-fractured-future.png',
      alt: '3D viewport capture of World 3 The Fractured Future showing celestial platforms and neon Research Spire'
    },
    {
      id: 'gal_w4',
      group: 'worlds',
      title: 'Final Chapter: The Last Timeline',
      subtitle: 'Live WebGL capture: Zero Horizon synchronization dais and Primordial Chrono Core',
      category: 'Final Chapter',
      image: '/assets/screenshots/world-final-last-timeline.png',
      alt: '3D viewport capture of World 4 The Last Timeline showing golden and violet convergent rings around the Primordial Core'
    },
    {
      id: 'gal_hud',
      group: 'gameplay',
      title: 'Interactive Buyer Evaluation Slice',
      subtitle: 'Real-time objective tracker, slice steps, and zero-PII evaluation HUD',
      category: 'Gameplay HUD',
      image: '/assets/screenshots/gameplay-demo-hud.png',
      alt: 'AERVYN interactive demo evaluation interface showing slice objectives and real-time HUD'
    },
    {
      id: 'gal_launcher',
      group: 'gameplay',
      title: 'Multi-Slot Cloud Game Launcher',
      subtitle: '4-slot cloud save continuum selector, world selector, codex, and controls',
      category: 'Game Launcher',
      image: '/assets/screenshots/game-launcher.png',
      alt: 'AERVYN multi-slot cloud game launcher displaying Slot 1 through Slot 3 and navigation tiles'
    },
    {
      id: 'gal_pres',
      group: 'commercial',
      title: 'Executive Buyer Presentation Deck',
      subtitle: 'Guided 10-section B2B architecture, white-label, and deployment deck',
      category: 'Presentation',
      image: '/assets/screenshots/buyer-presentation.png',
      alt: 'AERVYN interactive B2B commercial presentation slide view'
    },
    {
      id: 'gal_hub',
      group: 'commercial',
      title: 'Interactive B2B Buyer Demo Room',
      subtitle: 'Self-service technical readiness checker, guided walkthrough, and sandbox access',
      category: 'Buyer Demo Room',
      image: '/assets/screenshots/buyer-demo-hub.png',
      alt: 'AERVYN Interactive Product Showcase and browser compatibility checker interface'
    }
  ];

  const visibleGalleryItems = activeGalleryTab === 'all'
    ? allGalleryItems
    : allGalleryItems.filter((item) => item.group === activeGalleryTab);

  // Keyboard navigation for Screenshot Lightbox
  useEffect(() => {
    if (lightboxIndex === null) return;
    const handleKey = (e) => {
      if (e.key === 'Escape') setLightboxIndex(null);
      if (e.key === 'ArrowRight') setLightboxIndex((prev) => (prev + 1) % visibleGalleryItems.length);
      if (e.key === 'ArrowLeft') setLightboxIndex((prev) => (prev - 1 + visibleGalleryItems.length) % visibleGalleryItems.length);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [lightboxIndex, visibleGalleryItems.length]);

  // Buyer Objection Handling & FAQ Items (Factual answers grounded in architecture & contract terms)
  const faqList = [
    {
      q: 'Is this the full source code?',
      a: 'Source delivery depends on the purchased tier and signed contract. Core Source packages include the complete Laravel 12 backend, React + Vite frontend, 3D Three.js/R3F scenes, migrations, tests, and documentation (excluding local environment files and vendor caches).'
    },
    {
      q: 'Can I change the branding?',
      a: 'Yes. The built-in White-Label Branding & Product CMS allows administrators to update the product title, logo, favicon, accent colors, and public landing copy. Security, authentication, server configuration, and protected infrastructure settings remain governed by the application architecture.'
    },
    {
      q: 'Can I deploy it on my own server?',
      a: 'Yes. AERVYN is self-hosted on Linux or Windows servers supporting PHP 8.2+, Composer, MySQL 8.0+ / MariaDB 10.11+, Node.js for building frontend assets, Nginx or Apache, and HTTPS.'
    },
    {
      q: 'Can I modify the game?',
      a: 'Code modification rights are governed by your selected package and signed commercial agreement. Source-licensed buyers can customize game scenes, UI, missions, and platform modules directly.'
    },
    {
      q: 'Can you add new worlds?',
      a: 'Yes. AERVYN includes the v1.2 Content Expansion Framework (`admin/expansions`) for modular worlds, missions, NPCs, puzzles, and versioning. Adding bespoke new worlds beyond existing content is scoped separately as custom development.'
    },
    {
      q: 'Can this become a mobile app?',
      a: 'Currently AERVYN runs natively inside mobile and desktop WebGL 2.0 browsers with a verified responsive virtual touch HUD (360px–844px Chrome/Edge tested). Native iOS/Android store wrappers or store packaging are not included by default and would require separate development.'
    },
    {
      q: 'Can this be published commercially?',
      a: 'Commercial publication rights are defined by the final signed commercial agreement. Original AERVYN code is seller-authored; third-party OSS libraries carry permissive licenses, while gsap (^3.15.1) uses the Webflow/GSAP Standard License requiring buyer legal verification for applicable commercial deployments.'
    },
    {
      q: 'Can you provide support?',
      a: 'Onboarding guidance and technical handover support are available according to the agreed package or a separately documented maintenance/support addendum; undefined SLAs are not implied outside written contract terms.'
    },
    {
      q: 'Can I own the source code?',
      a: 'Software licensing rights, source code delivery/ownership, and underlying intellectual property (IP) ownership are distinct legal concepts. Ownership transfers only where explicitly stated in the signed commercial contract.'
    },
    {
      q: 'Is PlayStation certification included?',
      a: 'No. AERVYN is a browser-based WebGL 2.0 and Laravel web software platform. There is no claim of PlayStation certification or console platform release.'
    }
  ];

  return (
    <div className="commercial-sales-platform">
      
      {/* 1. CINEMATIC HERO SECTION */}
      <section
        style={{
          minHeight: 'calc(100vh - 74px)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          padding: '4rem 1.5rem',
          position: 'relative',
          overflow: 'hidden',
          background: 'radial-gradient(circle at 50% 35%, rgba(22, 140, 255, 0.18) 0%, rgba(112, 71, 255, 0.1) 35%, rgba(6, 9, 19, 0.98) 75%)'
        }}
      >
        {/* Ambient Glow Aura */}
        <div
          style={{
            position: 'absolute',
            width: '700px',
            height: '700px',
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(0, 217, 255, 0.15) 0%, transparent 70%)',
            filter: 'blur(80px)',
            pointerEvents: 'none',
            zIndex: 1
          }}
        />

        <div style={{ position: 'relative', zIndex: 2, maxWidth: '980px' }}>
          {/* Official Brand Logo */}
          <div style={{ marginBottom: '1.75rem' }}>
            <Logo size="hero" glow={true} showTagline={false} />
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '1.25rem' }}>
            <Badge variant="cyan" size="md">
              {t('landing.badgeCommercial', 'COMMERCIAL 3D WEB ADVENTURE • B2B TURNKEY PACKAGE')}
            </Badge>
            <Badge variant="purple" size="md">
              {t('landing.badgeTurnkey', 'B2B LICENSING & SOURCE PACKAGES • LARAVEL + THREE.JS')}
            </Badge>
          </div>

          {/* Master Tagline */}
          <h1
            style={{
              fontSize: 'clamp(1.5rem, 3.8vw, 2.4rem)',
              letterSpacing: '0.14em',
              textTransform: 'uppercase',
              fontWeight: 800,
              marginBottom: '1.25rem',
              color: '#FFFFFF',
              textShadow: '0 0 25px rgba(0, 217, 255, 0.4)'
            }}
          >
            {language === 'en' ? content.tagline : t('landing.tagline', content.tagline)}
          </h1>

          <p
            style={{
              fontSize: 'clamp(1.05rem, 2vw, 1.25rem)',
              color: 'var(--color-text-secondary)',
              lineHeight: 1.65,
              maxWidth: '800px',
              margin: '0 auto 2.5rem auto'
            }}
          >
            {language === 'en' ? content.intro_text : t('landing.introText', content.intro_text)}
          </p>

          {/* Main Action CTAs */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '1rem',
              flexWrap: 'wrap',
              marginBottom: '2rem'
            }}
          >
            <Link to="/demo" onClick={() => { playPortal(); playClick(); }}>
              <Button variant="cyan" size="lg" icon={Sparkles} style={{ background: 'linear-gradient(135deg, var(--color-cyan), #7047ff)', fontWeight: 800 }}>
                {t('landing.playDemo', 'PLAY DEMO')}
              </Button>
            </Link>

            <a href="#overview" onClick={playClick}>
              <Button variant="outline" size="lg" icon={Globe}>
                {t('landing.exploreProduct', 'EXPLORE PRODUCT')}
              </Button>
            </a>

            <a href="#inquiry" onClick={playClick}>
              <Button variant="ghost" size="lg" icon={Send} style={{ border: '1px solid var(--border-gold)', color: 'var(--color-gold)' }}>
                {t('landing.requestPackage', 'REQUEST BUYER PACKAGE')}
              </Button>
            </a>

            <Link to="/buyer-demo" onClick={playClick}>
              <Button variant="outline" size="lg" icon={Play} className="border-cyan-400 text-cyan-300">
                {t('landing.buyerDemoRoom', 'BUYER DEMO ROOM')}
              </Button>
            </Link>

            <a href="#trailer" onClick={() => { playPortal(); playClick(); }}>
              <Button variant="ghost" size="lg" icon={Video} style={{ border: '1px solid var(--border-cyan)', color: '#bae6fd' }}>
                {t('landing.trailerBtn', 'IN-ENGINE TRAILER')}
              </Button>
            </a>

            <Link to="/presentation" onClick={playClick}>
              <Button variant="ghost" size="lg" icon={Monitor} style={{ border: '1px solid var(--border-purple)', color: '#d8b4fe' }}>
                {t('landing.presentationBtn', 'BUYER PRESENTATION')}
              </Button>
            </Link>
          </div>

          {/* Secondary Quick Jump Navigation Links */}
          <div style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: '1.25rem', fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>
            <a href="#worlds" className="hover:text-cyan-400 transition-colors">{t('landing.quickWorlds', '4 Story Worlds')}</a>
            <span>•</span>
            <a href="#mechanics" className="hover:text-cyan-400 transition-colors">{t('landing.quickMechanics', 'Gameplay Mechanics')}</a>
            <span>•</span>
            <a href="#gallery" className="hover:text-cyan-400 transition-colors">{t('landing.quickGallery', 'Screenshot Gallery')}</a>
            <span>•</span>
            <a href="#packages" className="hover:text-cyan-400 transition-colors">{t('landing.quickPackages', 'Package Tiers')}</a>
            <span>•</span>
            <a href="#specs" className="hover:text-cyan-400 transition-colors">{t('landing.quickSpecs', 'System Specs')}</a>
            <span>•</span>
            <Link to="/brochure" className="text-cyan-400 font-semibold hover:underline flex items-center gap-1">
              <FileText className="w-3.5 h-3.5" /> {t('landing.quickBrochure', 'Printable Brochure')}
            </Link>
          </div>
        </div>
      </section>

      {/* 2. CINEMATIC PRODUCT INTRO & FRACTURED CONTINUUM */}
      <section style={{ padding: '5.5rem 0', background: 'var(--bg-secondary)', borderTop: '1px solid var(--border-subtle)', borderBottom: '1px solid var(--border-subtle)' }}>
        <div className="app-container">
          <div style={{ maxWidth: '880px', margin: '0 auto', textAlign: 'center' }}>
            <Badge variant="cyan" size="sm" style={{ marginBottom: '1rem' }}>
              {t('landing.preludeBadge', 'CINEMATIC PRELUDE')}
            </Badge>
            <h2 style={{ fontSize: '2.2rem', color: '#FFFFFF', marginBottom: '1.25rem' }}>
              {t('landing.preludeTitle', 'The Mystery of the Fractured Continuum')}
            </h2>
            <p style={{ fontSize: '1.05rem', lineHeight: 1.8, color: 'var(--color-text-secondary)', marginBottom: '1.5rem' }}>
              When an ancient temporal catalyst—the <strong>Chrono Keystone</strong>—shattered into chronological fragments, the flow of linear time collapsed. Ancient kingdoms were frozen in eternal stasis, modern metropolises split under temporal seismic tremors, and cybernetic futures fractured into paradox loops.
            </p>
            <p style={{ fontSize: '0.98rem', lineHeight: 1.8, color: 'var(--color-text-muted)' }}>
              As the temporal voyager, players manipulate spacetime portals, stabilize energetic distortions, decode ancient runic dial mechanisms, and face the cosmic guardian <strong>The Chronarch</strong> to choose the ultimate fate of reality.
            </p>
          </div>
        </div>
      </section>

      {/* 3. GAME OVERVIEW & CORE EXPLORATION LOOP */}
      <section id="overview" style={{ padding: '6rem 0', background: 'var(--bg-primary)' }}>
        <div className="app-container">
          <div style={{ textAlign: 'center', marginBottom: '3.5rem' }}>
            <Badge variant="gold" size="sm" style={{ marginBottom: '1rem' }}>
              PRODUCT OVERVIEW
            </Badge>
            <h2 style={{ fontSize: '2.2rem', color: '#FFFFFF' }}>{content.overview_heading}</h2>
            <p style={{ marginTop: '0.75rem', color: 'var(--color-text-secondary)', maxWidth: '780px', margin: '0.75rem auto 0 auto', lineHeight: 1.7 }}>
              {content.overview_text}
            </p>
          </div>

          {/* Core Player Experience Flow */}
          <div style={{ marginTop: '2.5rem', padding: '2rem', background: 'rgba(8, 12, 26, 0.6)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-subtle)' }}>
            <h3 style={{ fontSize: '1.15rem', color: '#FFFFFF', marginBottom: '1.5rem', textAlign: 'center', letterSpacing: '0.05em' }}>
              THE CORE 9-STEP PLAYER ENGAGEMENT LOOP
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(100px, 1fr))', gap: '1rem', textAlign: 'center' }}>
              {[
                { step: '1. Discover', desc: 'Awaken in uncharted era' },
                { step: '2. Explore', desc: 'Survey 3D terrain' },
                { step: '3. Investigate', desc: 'Uncover lore codex' },
                { step: '4. Solve', desc: 'Align dial mechanisms' },
                { step: '5. Collect', desc: 'Gather Chrono Shards' },
                { step: '6. Travel', desc: 'Shift spacetime eras' },
                { step: '7. Survive', desc: 'Overcome hazards' },
                { step: '8. Decide', desc: 'Dual campaign ending' },
                { step: '9. Complete', desc: 'Synchronize cloud save' }
              ].map((item, idx) => (
                <div key={idx} style={{ padding: '1rem 0.5rem', background: 'rgba(22, 140, 255, 0.05)', borderRadius: 'var(--radius-sm)', border: '1px solid rgba(0, 217, 255, 0.15)' }}>
                  <div style={{ color: 'var(--color-cyan)', fontWeight: 'bold', fontSize: '0.88rem', marginBottom: '0.25rem' }}>
                    {item.step}
                  </div>
                  <div style={{ color: 'var(--color-text-muted)', fontSize: '0.75rem' }}>
                    {item.desc}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 4. GAMEPLAY SHOWCASE (8 KEY MECHANICS) */}
      <section id="mechanics" style={{ padding: '6rem 0', background: 'var(--bg-secondary)', borderTop: '1px solid var(--border-subtle)' }}>
        <div className="app-container">
          <div style={{ textAlign: 'center', marginBottom: '3.5rem' }}>
            <Badge variant="purple" size="sm" style={{ marginBottom: '1rem' }}>
              GAME ENGINE CAPABILITIES
            </Badge>
            <h2 style={{ fontSize: '2.2rem', color: '#FFFFFF' }}>8 Production-Grade Gameplay Mechanics</h2>
            <p style={{ marginTop: '0.5rem', color: 'var(--color-text-muted)' }}>
              Built specifically for browser execution using WebGL 2.0 and Web Audio without external runtime plugins.
            </p>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: '1.75rem'
            }}
          >
            {mechanics.map((m, idx) => {
              const Icon = m.icon;
              return (
                <div
                  key={idx}
                  className="glass-panel"
                  style={{
                    padding: '2rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '1rem'
                  }}
                >
                  <div
                    style={{
                      width: '46px',
                      height: '46px',
                      borderRadius: 'var(--radius-sm)',
                      background: 'rgba(0, 217, 255, 0.15)',
                      border: '1px solid var(--border-cyan)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: 'var(--color-cyan)'
                    }}
                  >
                    <Icon size={22} />
                  </div>
                  <h3 style={{ fontSize: '1.15rem', color: '#FFFFFF', margin: 0 }}>{m.title}</h3>
                  <p style={{ fontSize: '0.92rem', color: 'var(--color-text-muted)', lineHeight: 1.6, margin: 0 }}>
                    {m.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. WORLDS SHOWCASE */}
      <section id="worlds" style={{ padding: '6rem 0', background: 'var(--bg-primary)', borderTop: '1px solid var(--border-subtle)' }}>
        <div className="app-container">
          <div style={{ textAlign: 'center', marginBottom: '3.5rem' }}>
            <Badge variant="cyan" size="sm" style={{ marginBottom: '1rem' }}>
              THE 4 TIMELINE WORLDS
            </Badge>
            <h2 style={{ fontSize: '2.2rem', color: '#FFFFFF' }}>Immersive Chronological Environments</h2>
            <p style={{ marginTop: '0.5rem', color: 'var(--color-text-muted)', maxWidth: '650px', margin: '0.5rem auto 0 auto' }}>
              Each timeline features distinct procedural atmospheric shaders, lighting palettes, custom environmental obstacles, and puzzle challenges.
            </p>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: '1.75rem'
            }}
          >
            {worlds.map((w) => (
              <Card
                key={w.id}
                title={w.title}
                subtitle={w.epoch}
                style={{
                  background: w.gradient,
                  borderColor: w.border
                }}
              >
                {w.image && (
                  <div style={{ marginBottom: '0.9rem', borderRadius: '8px', overflow: 'hidden', border: '1px solid rgba(255,255,255,0.12)', aspectRatio: '16/9', backgroundColor: '#050814' }}>
                    <img
                      src={w.image}
                      alt={`${w.title} in-engine 3D environment preview`}
                      loading="lazy"
                      decoding="async"
                      style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                    />
                  </div>
                )}
                <div style={{ marginBottom: '1rem' }}>
                  <span
                    style={{
                      fontSize: '0.75rem',
                      textTransform: 'uppercase',
                      padding: '0.2rem 0.6rem',
                      borderRadius: 'var(--radius-sm)',
                      background: 'rgba(255, 255, 255, 0.08)',
                      color: w.color,
                      letterSpacing: '0.05em',
                      fontWeight: 600
                    }}
                  >
                    {w.tag}
                  </span>
                </div>
                <p style={{ fontSize: '0.92rem', color: 'var(--color-text-secondary)', lineHeight: 1.6 }}>
                  {w.description}
                </p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* 6. TIME TRAVEL SYSTEM & DUAL CAMPAIGN ENDINGS */}
      <section style={{ padding: '5.5rem 0', background: 'var(--bg-secondary)', borderTop: '1px solid var(--border-subtle)' }}>
        <div className="app-container">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '3rem', alignItems: 'center' }}>
            <div>
              <Badge variant="purple" size="sm" style={{ marginBottom: '1rem' }}>
                SPATIAL DYNAMICS
              </Badge>
              <h2 style={{ fontSize: '2.1rem', color: '#FFFFFF', marginBottom: '1.25rem' }}>
                Seamless Real-Time Chronological Portals
              </h2>
              <p style={{ fontSize: '1rem', lineHeight: 1.7, color: 'var(--color-text-secondary)', marginBottom: '1rem' }}>
                Players activate ancient gateway arches to physically transition between eras. The environment morphs dynamically: crumbled stone walls in World 2 become intact ancient monuments in World 1, while flooded streets become synthetic laser corridors in World 3.
              </p>
              <ul style={{ listStyle: 'none', padding: 0, margin: '1.5rem 0', display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.92rem', color: 'var(--color-text-muted)' }}>
                <li className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-cyan-400" />
                  <span>Cause-and-effect puzzles spanning across centuries</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-cyan-400" />
                  <span>Chrono Energy fuel gating and cooldown mechanics</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-cyan-400" />
                  <span>Zero loading screens between local era phase shifts</span>
                </li>
              </ul>
            </div>

            <div className="p-6 rounded-xl bg-gray-900/80 border border-purple-500/30">
              <h3 className="text-lg font-bold text-white mb-3 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-purple-400" /> Branching Campaign Dual Endings
              </h3>
              <p className="text-xs text-gray-300 leading-relaxed mb-4">
                At the climax of the Final Chapter, players defeat The Chronarch and make a defining moral and temporal choice:
              </p>
              <div className="space-y-3">
                <div className="p-3 rounded bg-cyan-950/40 border border-cyan-500/20">
                  <strong className="text-cyan-300 text-xs block mb-1">Ending A: Timeline Restoration</strong>
                  <span className="text-xs text-gray-400">Sacrifice the Chrono Keystone to seal the rifts, restoring linear history at the cost of personal transcendence.</span>
                </div>
                <div className="p-3 rounded bg-purple-950/40 border border-purple-500/20">
                  <strong className="text-purple-300 text-xs block mb-1">Ending B: Timeline Transcendence</strong>
                  <span className="text-xs text-gray-400">Absorb the Keystone power to become the eternal watcher of all timelines, accepting perpetual detachment from mortal reality.</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 7. PRODUCT SCREENSHOT GALLERY WITH LIGHTBOX */}
      <section id="gallery" style={{ padding: '6rem 0', background: 'var(--bg-primary)', borderTop: '1px solid var(--border-subtle)' }}>
        <div className="app-container">
          <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
            <Badge variant="cyan" size="sm" style={{ marginBottom: '1rem' }}>
              IN-ENGINE & APPLICATION CAPTURES
            </Badge>
            <h2 style={{ fontSize: '2.2rem', color: '#FFFFFF' }}>{content.gallery_title}</h2>
            <p style={{ marginTop: '0.5rem', color: 'var(--color-text-muted)' }}>
              {content.gallery_subtitle}
            </p>

            {/* Gallery Category Tabs */}
            <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem', marginTop: '2rem', flexWrap: 'wrap' }} role="tablist" aria-label="Screenshot Categories">
              {[
                { key: 'all', label: 'All Captures (8)' },
                { key: 'worlds', label: '3D Story Worlds (4)' },
                { key: 'gameplay', label: 'Gameplay & Launcher (2)' },
                { key: 'commercial', label: 'Buyer Showcase & Deck (2)' }
              ].map(tab => (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={activeGalleryTab === tab.key}
                  onClick={() => { setActiveGalleryTab(tab.key); playClick(); }}
                  style={{
                    padding: '0.5rem 1.25rem',
                    borderRadius: 'var(--radius-sm)',
                    fontSize: '0.88rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                    background: activeGalleryTab === tab.key ? 'var(--color-cyan)' : 'rgba(255, 255, 255, 0.05)',
                    color: activeGalleryTab === tab.key ? '#000000' : 'var(--color-text-secondary)',
                    border: '1px solid ' + (activeGalleryTab === tab.key ? 'var(--color-cyan)' : 'var(--border-subtle)')
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Real Screenshot Cards Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.5rem' }}>
            {visibleGalleryItems.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => { playClick(); setLightboxIndex(idx); }}
                aria-label={`View fullscreen screenshot: ${item.title}`}
                className="group cursor-pointer rounded-lg overflow-hidden border border-gray-800 hover:border-cyan-500/60 transition-all bg-[#0c1222] flex flex-col justify-between text-left p-0"
              >
                <div style={{ position: 'relative', width: '100%', aspectRatio: '16 / 9', overflow: 'hidden', backgroundColor: '#050814' }}>
                  <img
                    src={item.image}
                    alt={item.alt}
                    loading="lazy"
                    decoding="async"
                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', transition: 'transform 0.35s ease' }}
                    className="group-hover:scale-105"
                  />
                  <div style={{ position: 'absolute', top: '0.65rem', left: '0.65rem', right: '0.65rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span className="text-xs uppercase font-mono px-2 py-0.5 rounded bg-black/75 text-cyan-300 border border-cyan-500/35">
                      {item.category}
                    </span>
                    <span className="p-1.5 rounded bg-black/65 text-gray-200 border border-white/15">
                      <Maximize2 className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
                <div className="p-4" style={{ width: '100%' }}>
                  <h4 className="font-bold text-sm text-white group-hover:text-cyan-300 transition-colors mb-1">
                    {item.title}
                  </h4>
                  <p className="text-xs text-gray-400 leading-relaxed m-0">
                    {item.subtitle}
                  </p>
                </div>
              </button>
            ))}
          </div>

          {/* Fullscreen Accessible Lightbox Modal */}
          {lightboxIndex !== null && visibleGalleryItems[lightboxIndex] && (
            <div
              role="dialog"
              aria-modal="true"
              aria-label={visibleGalleryItems[lightboxIndex].title}
              className="fixed inset-0 z-50 bg-black/92 backdrop-blur-md flex items-center justify-center p-4"
              onClick={() => setLightboxIndex(null)}
            >
              <div
                className="relative max-w-5xl w-full bg-[#0d1326] border border-cyan-500/40 rounded-xl p-4 sm:p-6 shadow-2xl"
                onClick={e => e.stopPropagation()}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', gap: '0.75rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                    <span className="text-xs uppercase font-mono px-2 py-1 rounded bg-cyan-950 text-cyan-300 border border-cyan-500/30">
                      {visibleGalleryItems[lightboxIndex].category}
                    </span>
                    <h3 className="text-base sm:text-xl font-bold text-white m-0">
                      {visibleGalleryItems[lightboxIndex].title}
                    </h3>
                  </div>
                  <button
                    type="button"
                    aria-label="Close fullscreen preview"
                    onClick={() => setLightboxIndex(null)}
                    className="p-2 rounded-lg text-gray-300 hover:text-white bg-white/5 border border-white/10"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div style={{ borderRadius: '10px', overflow: 'hidden', border: '1px solid rgba(255,255,255,0.12)', backgroundColor: '#040611', maxHeight: '72vh' }}>
                  <img
                    src={visibleGalleryItems[lightboxIndex].image}
                    alt={visibleGalleryItems[lightboxIndex].alt}
                    style={{ width: '100%', height: 'auto', maxHeight: '72vh', objectFit: 'contain', display: 'block', margin: '0 auto' }}
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginTop: '0.9rem' }}>
                  <p className="text-xs sm:text-sm text-gray-300 m-0">
                    {visibleGalleryItems[lightboxIndex].subtitle}
                  </p>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setLightboxIndex((prev) => (prev - 1 + visibleGalleryItems.length) % visibleGalleryItems.length)}
                    >
                      Prev
                    </Button>
                    <Button
                      variant="cyan"
                      size="sm"
                      onClick={() => setLightboxIndex((prev) => (prev + 1) % visibleGalleryItems.length)}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 8. IN-ENGINE 3D CINEMATIC TRAILER EXPERIENCE */}
      <section id="trailer" style={{ padding: '5.5rem 0', background: 'var(--bg-secondary)', borderTop: '1px solid var(--border-subtle)' }}>
        <div className="app-container">
          <div style={{ maxWidth: '980px', margin: '0 auto' }}>
            <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
              <Badge variant="purple" size="sm" style={{ marginBottom: '1rem' }}>
                REAL-TIME IN-ENGINE TRAILER
              </Badge>
              <h2 style={{ fontSize: '2.1rem', color: '#FFFFFF', marginBottom: '0.75rem' }}>
                {content.trailer_title}
              </h2>
              <p style={{ color: 'var(--color-text-muted)', fontSize: '0.95rem', maxWidth: '720px', margin: '0 auto' }}>
                {content.trailer_subtitle}
              </p>
            </div>

            <CinematicTrailerPlayer
              initialCut={content.trailer_default_cut || 'main'}
              autoPlay={false}
              onExploreDemo={() => { window.location.href = '/demo'; }}
            />
          </div>
        </div>
      </section>

      {/* 9. ENTERPRISE ADMIN SUITE & ANALYTICS SHOWCASE */}
      <section style={{ padding: '6rem 0', background: 'var(--bg-primary)', borderTop: '1px solid var(--border-subtle)' }}>
        <div className="app-container">
          <div style={{ textAlign: 'center', marginBottom: '3.5rem' }}>
            <Badge variant="gold" size="sm" style={{ marginBottom: '1rem' }}>
              COMPLETE OPERATIONAL CONTROL
            </Badge>
            <h2 style={{ fontSize: '2.2rem', color: '#FFFFFF' }}>23-Module Enterprise Admin Suite</h2>
            <p style={{ marginTop: '0.5rem', color: 'var(--color-text-muted)', maxWidth: '650px', margin: '0.5rem auto 0 auto' }}>
              A full commercial back-office suite to manage players, adjust game parameters, inspect lead pipelines, and monitor telemetry in real time.
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1.5rem' }}>
            {[
              { title: 'Player Management', desc: 'Inspect registrations, grant XP, moderate accounts, and review play history.' },
              { title: 'Mission & World Tuning', desc: 'Enable/disable worlds, tune target score requirements, and inspect level metrics.' },
              { title: 'Commercial Lead CRM', desc: 'Triage B2B buyer inquiries, set priority tags, log follow-up notes, and export CSV.' },
              { title: 'White-Label Branding Suite', desc: 'Reskin logo, game title, and primary/secondary color schemes without code changes.' },
              { title: 'Product Marketing CMS', desc: 'Edit public landing page marketing copy, taglines, and contact details live.' },
              { title: 'Session Telemetry & Analytics', desc: 'Zero-PII conversion funnel metrics, completion duration, and error monitoring.' },
              { title: 'Social & Challenge Moderation', desc: 'Review async player challenges, time-trial medals, and global leaderboards.' },
              { title: 'Role-Based Access Control', desc: 'Multi-admin permissions, audit trail logging, and secure Sanctum session tokens.' }
            ].map((mod, idx) => (
              <div
                key={idx}
                className="p-5 rounded-lg bg-[#0b1020] border border-gray-800 hover:border-cyan-500/40 transition-colors"
              >
                <div className="flex items-center gap-2 mb-2">
                  <CheckCircle className="w-4 h-4 text-cyan-400" />
                  <h4 className="font-bold text-sm text-white">{mod.title}</h4>
                </div>
                <p className="text-xs text-gray-400 leading-relaxed">
                  {mod.desc}
                </p>
              </div>
            ))}
          </div>

          <div style={{ textAlign: 'center', marginTop: '3rem' }}>
            <Link to="/admin/login" onClick={playClick}>
              <Button variant="outline" size="md" icon={LockIcon}>
                Access Admin Portal Login
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* 10. COMMERCIAL PACKAGE TIERS & COMPARISON TABLE */}
      <section id="packages" style={{ padding: '6rem 0', background: 'var(--bg-secondary)', borderTop: '1px solid var(--border-subtle)' }}>
        <div className="app-container">
          <div style={{ textAlign: 'center', marginBottom: '3.5rem' }}>
            <Badge variant="cyan" size="sm" style={{ marginBottom: '1rem' }}>
              COMMERCIAL PACKAGES &amp; LICENSING
            </Badge>
            <h2 style={{ fontSize: '2.2rem', color: '#FFFFFF' }}>Commercial Packages &amp; Handover Structure</h2>
            <p style={{ marginTop: '0.5rem', color: 'var(--color-text-muted)' }}>
              Final rights and licensing terms are defined by the signed commercial agreement.
            </p>
          </div>

          {/* 4 Configurable Commercial Packages (A-D) */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1.5rem', marginBottom: '3rem' }}>
            {/* Package A */}
            <div className="p-6 rounded-xl bg-gray-900/70 border border-cyan-500/30 flex flex-col justify-between">
              <div>
                <span className="text-xs font-mono uppercase text-cyan-400 font-bold">PACKAGE A — GAME SOURCE</span>
                <h3 className="text-xl font-bold text-white mt-1 mb-2">{content.package_a_name}</h3>
                <p className="text-xs text-gray-400 mb-4 leading-relaxed">
                  {content.package_a_desc}
                </p>
                <div className="text-lg font-black text-cyan-300 font-mono mb-4">
                  {content.package_a_price || 'CONTACT FOR PRICING'}
                </div>
                <ul className="space-y-2 text-xs text-gray-300 border-t border-gray-800 pt-4">
                  <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-cyan-400" /> React + Vite Frontend Source</li>
                  <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-cyan-400" /> Laravel 12 Backend &amp; 27 Migrations</li>
                  <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-cyan-400" /> All 4 Worlds, Boss &amp; Dual Endings</li>
                  <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-cyan-400" /> Admin Suite &amp; 21 Buyer Handover Docs</li>
                </ul>
              </div>
              <a
                href="#inquiry"
                onClick={() => setFormData((prev) => ({ ...prev, inquiry_type: 'game_purchase', interested_package: content.package_a_name }))}
                className="mt-6"
              >
                <Button variant="cyan" size="sm" className="w-full">
                  Inquire Package A
                </Button>
              </a>
            </div>

            {/* Package B */}
            <div className="p-6 rounded-xl bg-gray-900/70 border border-purple-500/40 relative flex flex-col justify-between shadow-lg shadow-purple-500/10">
              <div>
                <span className="text-xs font-mono uppercase text-purple-400 font-bold">PACKAGE B — COMMERCIAL LICENSE</span>
                <h3 className="text-xl font-bold text-white mt-1 mb-2">{content.package_b_name}</h3>
                <p className="text-xs text-gray-400 mb-4 leading-relaxed">
                  {content.package_b_desc}
                </p>
                <div className="text-lg font-black text-purple-300 font-mono mb-4">
                  {content.package_b_price || 'CONTACT FOR PRICING'}
                </div>
                <ul className="space-y-2 text-xs text-gray-300 border-t border-gray-800 pt-4">
                  <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-purple-400" /> Non-Exclusive Commercial Deployment</li>
                  <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-purple-400" /> Scoped Adaptation &amp; Branding Options</li>
                  <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-purple-400" /> Deployment Guide &amp; Verification Scripts</li>
                  <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-purple-400" /> Terms Agreed in Commercial Contract</li>
                </ul>
              </div>
              <a
                href="#inquiry"
                onClick={() => setFormData((prev) => ({ ...prev, inquiry_type: 'b2b_licensing', interested_package: content.package_b_name }))}
                className="mt-6"
              >
                <Button variant="outline" size="sm" className="w-full border-purple-500 text-purple-300">
                  Inquire Package B
                </Button>
              </a>
            </div>

            {/* Package C */}
            <div className="p-6 rounded-xl bg-gray-900/70 border border-amber-500/30 flex flex-col justify-between">
              <div>
                <span className="text-xs font-mono uppercase text-amber-400 font-bold">PACKAGE C — WHITE-LABEL</span>
                <h3 className="text-xl font-bold text-white mt-1 mb-2">{content.package_c_name}</h3>
                <p className="text-xs text-gray-400 mb-4 leading-relaxed">
                  {content.package_c_desc}
                </p>
                <div className="text-lg font-black text-amber-300 font-mono mb-4">
                  {content.package_c_price || 'CONTACT FOR PRICING'}
                </div>
                <ul className="space-y-2 text-xs text-gray-300 border-t border-gray-800 pt-4">
                  <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-amber-400" /> Dynamic White-Label Branding Engine</li>
                  <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-amber-400" /> Feature Flags &amp; Product CMS Controls</li>
                  <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-amber-400" /> Buyer Demo Access Token System</li>
                  <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-amber-400" /> Deployment Configuration Support</li>
                </ul>
              </div>
              <a
                href="#inquiry"
                onClick={() => setFormData((prev) => ({ ...prev, inquiry_type: 'white_label', interested_package: content.package_c_name }))}
                className="mt-6"
              >
                <Button variant="ghost" size="sm" className="w-full border border-amber-500/40 text-amber-300">
                  Inquire Package C
                </Button>
              </a>
            </div>

            {/* Package D */}
            <div className="p-6 rounded-xl bg-gray-900/70 border border-emerald-500/30 flex flex-col justify-between">
              <div>
                <span className="text-xs font-mono uppercase text-emerald-400 font-bold">PACKAGE D — EXCLUSIVE CUSTOM</span>
                <h3 className="text-xl font-bold text-white mt-1 mb-2">{content.package_d_name}</h3>
                <p className="text-xs text-gray-400 mb-4 leading-relaxed">
                  {content.package_d_desc}
                </p>
                <div className="text-lg font-black text-emerald-300 font-mono mb-4">
                  {content.package_d_price || 'CUSTOM AGREEMENT'}
                </div>
                <ul className="space-y-2 text-xs text-gray-300 border-t border-gray-800 pt-4">
                  <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-emerald-400" /> Negotiated Exclusive Territory/IP</li>
                  <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-emerald-400" /> Bespoke Worlds or Expansion Modules</li>
                  <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-emerald-400" /> Dedicated Installation Verification</li>
                  <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-emerald-400" /> Optional Ongoing Maintenance SLA</li>
                </ul>
              </div>
              <a
                href="#inquiry"
                onClick={() => setFormData((prev) => ({ ...prev, inquiry_type: 'partnership', interested_package: content.package_d_name }))}
                className="mt-6"
              >
                <Button variant="ghost" size="sm" className="w-full border border-emerald-500/40 text-emerald-300">
                  Inquire Package D
                </Button>
              </a>
            </div>
          </div>

          {/* Licensing Explorer & 10-Stage Handover Process */}
          <div className="p-6 rounded-xl bg-[#090e1c] border border-cyan-500/20 mb-10">
            <h3 className="text-base font-bold text-white uppercase tracking-wider mb-3">
              Licensing Explorer &amp; Buyer Handover Stages
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', fontSize: '0.8rem', color: 'var(--color-text-secondary)', marginBottom: '1rem' }}>
              <div className="p-3 rounded bg-gray-900/60 border border-gray-800">
                <strong className="text-cyan-300 block mb-1">Software License</strong>
                Grants defined usage/deployment rights (non-exclusive, exclusive, or white-label) without necessarily transferring underlying IP title.
              </div>
              <div className="p-3 rounded bg-gray-900/60 border border-gray-800">
                <strong className="text-purple-300 block mb-1">Source Code Ownership / Delivery</strong>
                Covers editable backend/frontend source access, migrations, and self-hosting customization permissions per signed contract.
              </div>
              <div className="p-3 rounded bg-gray-900/60 border border-gray-800">
                <strong className="text-amber-300 block mb-1">IP Ownership</strong>
                Applies only when full title, brand marks, and story IP assignment are explicitly executed in the signed commercial agreement.
              </div>
            </div>
            <p className="text-xs text-gray-400 leading-relaxed mb-4">
              <strong>10-Stage Commercial Handover Workflow:</strong> (1) Commercial agreement &rarr; (2) Contracted settlement &rarr; (3) Buyer environment checklist &rarr; (4) Clean source/checksum preparation &rarr; (5) Installation &rarr; (6) Environment &amp; branding setup &rarr; (7) Buyer smoke verification &rarr; (8) Acceptance checklist sign-off &rarr; (9) Final repository/archive handover &rarr; (10) Optional maintenance/support.
            </p>
            <p className="text-xs text-gray-400 leading-relaxed m-0 border-t border-gray-800 pt-3">
              <strong>Legal &amp; Third-Party Transparency:</strong> Final terms must be agreed in the commercial contract. Open-source dependencies retain their respective licenses; <code>gsap</code> (^3.15.1) uses the Webflow/GSAP Standard License and requires buyer legal verification before commercialization.
            </p>
          </div>

          {/* Package Comparison Table */}
          <div className="border border-cyan-500/20 rounded-xl overflow-hidden bg-[#090e1c]">
            <div className="p-4 bg-gray-900/80 border-b border-gray-800">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                Comprehensive Package Deliverables Matrix
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-gray-800 text-gray-400 bg-gray-900/40">
                    <th className="p-3.5 font-bold">Feature / Component</th>
                    <th className="p-3.5 font-bold text-center text-cyan-400">Package A</th>
                    <th className="p-3.5 font-bold text-center text-purple-400">Package B</th>
                    <th className="p-3.5 font-bold text-center text-amber-400">Package C</th>
                    <th className="p-3.5 font-bold text-center text-emerald-400">Package D</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800/60 text-gray-300">
                  <tr>
                    <td className="p-3.5">Complete React 19 + Three.js Source Code</td>
                    <td className="p-3.5 text-center text-emerald-400">✓ Included</td>
                    <td className="p-3.5 text-center text-gray-400">Per Contract</td>
                    <td className="p-3.5 text-center text-emerald-400">Per Contract</td>
                    <td className="p-3.5 text-center text-emerald-400">✓ Included</td>
                  </tr>
                  <tr>
                    <td className="p-3.5">Complete Laravel 12 Backend API &amp; Sanctum</td>
                    <td className="p-3.5 text-center text-emerald-400">✓ Included</td>
                    <td className="p-3.5 text-center text-emerald-400">Deployment</td>
                    <td className="p-3.5 text-center text-emerald-400">✓ Included</td>
                    <td className="p-3.5 text-center text-emerald-400">✓ Included</td>
                  </tr>
                  <tr>
                    <td className="p-3.5">4 Story Worlds, Boss Battle, Dual Endings</td>
                    <td className="p-3.5 text-center text-emerald-400">✓ Included</td>
                    <td className="p-3.5 text-center text-emerald-400">✓ Included</td>
                    <td className="p-3.5 text-center text-emerald-400">✓ Included</td>
                    <td className="p-3.5 text-center text-emerald-400">✓ Included</td>
                  </tr>
                  <tr>
                    <td className="p-3.5">Admin Modules, Lead CRM &amp; Licensing Governance</td>
                    <td className="p-3.5 text-center text-emerald-400">✓ Included</td>
                    <td className="p-3.5 text-center text-emerald-400">✓ Included</td>
                    <td className="p-3.5 text-center text-emerald-400">✓ Included</td>
                    <td className="p-3.5 text-center text-emerald-400">✓ Included</td>
                  </tr>
                  <tr>
                    <td className="p-3.5">White-Label Dynamic Theming Suite</td>
                    <td className="p-3.5 text-center text-gray-500">Configurable</td>
                    <td className="p-3.5 text-center text-purple-400">Per Contract</td>
                    <td className="p-3.5 text-center text-emerald-400">Enabled</td>
                    <td className="p-3.5 text-center text-emerald-400">Custom Scoped</td>
                  </tr>
                  <tr>
                    <td className="p-3.5">Deployment Scripts &amp; 21-Doc Buyer Library</td>
                    <td className="p-3.5 text-center text-emerald-400">✓ Included</td>
                    <td className="p-3.5 text-center text-emerald-400">✓ Included</td>
                    <td className="p-3.5 text-center text-emerald-400">✓ Included</td>
                    <td className="p-3.5 text-center text-emerald-400">✓ Included</td>
                  </tr>
                  <tr>
                    <td className="p-3.5">Exclusivity, Resale &amp; IP Ownership Terms</td>
                    <td className="p-3.5 text-center text-gray-300" colSpan={4}>Defined strictly by the signed commercial agreement.</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* 11. FAQ ACCORDION SECTION */}
      <section style={{ padding: '6rem 0', background: 'var(--bg-primary)', borderTop: '1px solid var(--border-subtle)' }}>
        <div className="app-container" style={{ maxWidth: '840px' }}>
          <div style={{ textAlign: 'center', marginBottom: '3.5rem' }}>
            <Badge variant="cyan" size="sm" style={{ marginBottom: '1rem' }}>
              FREQUENTLY ASKED QUESTIONS
            </Badge>
            <h2 style={{ fontSize: '2.2rem', color: '#FFFFFF' }}>Commercial & Technical FAQ</h2>
            <p style={{ marginTop: '0.5rem', color: 'var(--color-text-muted)' }}>
              Clear, realistic answers for prospective publishers, studios, and enterprise buyers.
            </p>
          </div>

          <div className="space-y-3">
            {faqList.map((faq, idx) => (
              <div
                key={idx}
                className="rounded-lg border border-gray-800 bg-[#0a0f20] overflow-hidden transition-all"
              >
                <button
                  onClick={() => toggleFaq(idx)}
                  className="w-full p-4 text-left flex justify-between items-center text-sm font-bold text-white hover:text-cyan-300 transition-colors"
                >
                  <span>{faq.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-gray-400 transition-transform duration-200 ${
                      openFaq === idx ? 'rotate-180 text-cyan-400' : ''
                    }`}
                  />
                </button>
                {openFaq === idx && (
                  <div className="px-4 pb-4 pt-1 text-xs text-gray-300 leading-relaxed border-t border-gray-800/60 bg-gray-900/30">
                    {faq.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 12. ENHANCED COMMERCIAL INQUIRY FORM */}
      <section id="inquiry" style={{ padding: '6rem 0', background: 'var(--bg-secondary)', borderTop: '1px solid var(--border-subtle)' }}>
        <div className="app-container" style={{ maxWidth: '820px' }}>
          <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
            <Badge variant="gold" size="sm" style={{ marginBottom: '1rem' }}>
              COMMERCIAL INQUIRIES & ACQUISITION
            </Badge>
            <h2 style={{ fontSize: '2.2rem', color: '#FFFFFF' }}>Acquire or License AERVYN</h2>
            <p style={{ marginTop: '0.5rem', color: 'var(--color-text-muted)', marginBottom: '1.25rem' }}>
              Select an evaluation path below or submit structured commercial requirements directly to our B2B team.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '0.5rem' }}>
              {[
                { label: 'REQUEST A DEMO', type: 'technical_inquiry', pkg: 'Package B — Commercial License' },
                { label: 'REQUEST SOURCE PACKAGE', type: 'game_purchase', pkg: content.package_a_name },
                { label: 'REQUEST WHITE-LABEL', type: 'white_label', pkg: content.package_c_name },
                { label: 'DISCUSS CUSTOMIZATION', type: 'customization', pkg: content.package_b_name },
                { label: 'REQUEST COMMERCIAL PROPOSAL', type: 'b2b_licensing', pkg: content.package_b_name }
              ].map((cta) => (
                <Button
                  key={cta.label}
                  variant="outline"
                  size="sm"
                  onClick={() => setFormData((prev) => ({
                    ...prev,
                    inquiry_type: cta.type,
                    interested_package: cta.pkg,
                    message: prev.message || `Inquiry regarding ${cta.label.toLowerCase()}.`
                  }))}
                >
                  {cta.label}
                </Button>
              ))}
            </div>
          </div>

          <div
            className="glass-panel"
            style={{
              padding: '2.5rem',
              borderColor: 'var(--border-cyan)',
              boxShadow: '0 0 35px rgba(0, 217, 255, 0.12)'
            }}
          >
            {submitSuccess ? (
              <div style={{ textAlign: 'center', padding: '2.5rem 1rem' }}>
                <div
                  style={{
                    width: '64px',
                    height: '64px',
                    borderRadius: '50%',
                    backgroundColor: 'rgba(0, 217, 255, 0.2)',
                    color: 'var(--color-cyan)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    margin: '0 auto 1.5rem auto'
                  }}
                >
                  <CheckCircle size={34} />
                </div>
                <h3 style={{ color: '#FFFFFF', marginBottom: '0.75rem', fontSize: '1.4rem' }}>
                  Commercial Inquiry Received
                </h3>
                <p style={{ color: 'var(--color-text-secondary)', lineHeight: 1.6, maxWidth: '520px', margin: '0 auto 1.5rem auto', fontSize: '0.95rem' }}>
                  Thank you for your interest in AERVYN: Echoes of Time. Your inquiry has been logged in our lead triage system. Our engineering and business development team will review your specifications and contact you within 24 business hours.
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSubmitSuccess(false)}
                >
                  Send Another Inquiry
                </Button>
              </div>
            ) : (
              <form onSubmit={handleInquirySubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                {submitError && (
                  <div
                    style={{
                      padding: '0.9rem',
                      background: 'rgba(255, 71, 87, 0.15)',
                      border: '1px solid rgba(255, 71, 87, 0.4)',
                      borderRadius: 'var(--radius-sm)',
                      color: '#FF6B81',
                      fontSize: '0.88rem'
                    }}
                  >
                    {submitError}
                  </div>
                )}

                {/* Name & Email */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1.25rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--color-text-secondary)', marginBottom: '0.4rem' }}>
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Jane Doe"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '0.75rem 1rem',
                        backgroundColor: 'rgba(8, 11, 24, 0.8)',
                        border: '1px solid var(--border-subtle)',
                        borderRadius: 'var(--radius-sm)',
                        color: '#FFFFFF',
                        fontSize: '0.92rem'
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--color-text-secondary)', marginBottom: '0.4rem' }}>
                      Business Email *
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="jane@company.com"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '0.75rem 1rem',
                        backgroundColor: 'rgba(8, 11, 24, 0.8)',
                        border: '1px solid var(--border-subtle)',
                        borderRadius: 'var(--radius-sm)',
                        color: '#FFFFFF',
                        fontSize: '0.92rem'
                      }}
                    />
                  </div>
                </div>

                {/* Phone & Company */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1.25rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--color-text-secondary)', marginBottom: '0.4rem' }}>
                      Phone / Mobile (Optional)
                    </label>
                    <input
                      type="tel"
                      placeholder="+1 (555) 000-0000"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '0.75rem 1rem',
                        backgroundColor: 'rgba(8, 11, 24, 0.8)',
                        border: '1px solid var(--border-subtle)',
                        borderRadius: 'var(--radius-sm)',
                        color: '#FFFFFF',
                        fontSize: '0.92rem'
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--color-text-secondary)', marginBottom: '0.4rem' }}>
                      Company / Organization
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Acme Interactive"
                      value={formData.company}
                      onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '0.75rem 1rem',
                        backgroundColor: 'rgba(8, 11, 24, 0.8)',
                        border: '1px solid var(--border-subtle)',
                        borderRadius: 'var(--radius-sm)',
                        color: '#FFFFFF',
                        fontSize: '0.92rem'
                      }}
                    />
                  </div>
                </div>

                {/* Country, Budget Range & Preferred Contact */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.25rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--color-text-secondary)', marginBottom: '0.4rem' }}>
                      Country / Region
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. United States, Germany"
                      value={formData.country}
                      onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '0.75rem 1rem',
                        backgroundColor: 'rgba(8, 11, 24, 0.8)',
                        border: '1px solid var(--border-subtle)',
                        borderRadius: 'var(--radius-sm)',
                        color: '#FFFFFF',
                        fontSize: '0.92rem'
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--color-text-secondary)', marginBottom: '0.4rem' }}>
                      Estimated Budget Range
                    </label>
                    <select
                      value={formData.budget_range}
                      onChange={(e) => setFormData({ ...formData, budget_range: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '0.75rem 1rem',
                        backgroundColor: 'rgba(8, 11, 24, 0.8)',
                        border: '1px solid var(--border-subtle)',
                        borderRadius: 'var(--radius-sm)',
                        color: '#FFFFFF',
                        fontSize: '0.92rem'
                      }}
                    >
                      <option value="">Optional / Not Specified</option>
                      <option value="Under $10k">Under $10,000</option>
                      <option value="$10k-$25k">$10,000 – $25,000</option>
                      <option value="$25k-$50k">$25,000 – $50,000</option>
                      <option value="$50k+">$50,000+</option>
                      <option value="Undetermined">To Be Determined</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--color-text-secondary)', marginBottom: '0.4rem' }}>
                      Preferred Contact
                    </label>
                    <select
                      value={formData.preferred_contact}
                      onChange={(e) => setFormData({ ...formData, preferred_contact: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '0.75rem 1rem',
                        backgroundColor: 'rgba(8, 11, 24, 0.8)',
                        border: '1px solid var(--border-subtle)',
                        borderRadius: 'var(--radius-sm)',
                        color: '#FFFFFF',
                        fontSize: '0.92rem'
                      }}
                    >
                      <option value="email">Email</option>
                      <option value="phone">Phone / WhatsApp</option>
                      <option value="video_call">Video Call (Google Meet / Zoom)</option>
                    </select>
                  </div>
                </div>

                {/* Hidden Honeypot Anti-Spam Field */}
                <input
                  type="text"
                  name="_hp_trap"
                  tabIndex={-1}
                  autoComplete="off"
                  aria-hidden="true"
                  value={formData._hp_trap}
                  onChange={(e) => setFormData({ ...formData, _hp_trap: e.target.value })}
                  style={{ position: 'absolute', left: '-9999px', opacity: 0, pointerEvents: 'none' }}
                />

                {/* Inquiry Type & Interested Package */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1.25rem' }}>
                  <div>
                    <label htmlFor="inq-type" style={{ display: 'block', fontSize: '0.85rem', color: 'var(--color-text-secondary)', marginBottom: '0.4rem' }}>
                      Inquiry Type *
                    </label>
                    <select
                      id="inq-type"
                      value={formData.inquiry_type}
                      onChange={(e) => setFormData({ ...formData, inquiry_type: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '0.75rem 1rem',
                        backgroundColor: 'rgba(8, 11, 24, 0.8)',
                        border: '1px solid var(--border-subtle)',
                        borderRadius: 'var(--radius-sm)',
                        color: '#FFFFFF',
                        fontSize: '0.92rem'
                      }}
                    >
                      <option value="game_purchase">Complete Game Purchase</option>
                      <option value="white_label">White-Label Edition</option>
                      <option value="customization">Customization</option>
                      <option value="technical_support">Technical Support</option>
                      <option value="partnership">Partnership</option>
                      <option value="other">Other</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="inq-pkg" style={{ display: 'block', fontSize: '0.85rem', color: 'var(--color-text-secondary)', marginBottom: '0.4rem' }}>
                      Interested Package
                    </label>
                    <select
                      id="inq-pkg"
                      value={formData.interested_package}
                      onChange={(e) => setFormData({ ...formData, interested_package: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '0.75rem 1rem',
                        backgroundColor: 'rgba(8, 11, 24, 0.8)',
                        border: '1px solid var(--border-subtle)',
                        borderRadius: 'var(--radius-sm)',
                        color: '#FFFFFF',
                        fontSize: '0.92rem'
                      }}
                    >
                      <option value="Package A — Game Source">{content.package_a_name}</option>
                      <option value="Package B — Commercial License">{content.package_b_name}</option>
                      <option value="Package C — White-Label">{content.package_c_name}</option>
                      <option value="Package D — Exclusive Custom Package">{content.package_d_name}</option>
                      <option value="Technical Setup & Deployment Support">Technical Setup &amp; Deployment Support</option>
                    </select>
                  </div>
                </div>

                {/* Project Requirements */}
                <div>
                  <label htmlFor="inq-reqs" style={{ display: 'block', fontSize: '0.85rem', color: 'var(--color-text-secondary)', marginBottom: '0.4rem' }}>
                    Project Requirements (Optional)
                  </label>
                  <input
                    id="inq-reqs"
                    type="text"
                    placeholder="e.g. Custom branding, SSO login integration, private cloud deployment..."
                    value={formData.project_requirements}
                    onChange={(e) => setFormData({ ...formData, project_requirements: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '0.75rem 1rem',
                      backgroundColor: 'rgba(8, 11, 24, 0.8)',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: 'var(--radius-sm)',
                      color: '#FFFFFF',
                      fontSize: '0.92rem'
                    }}
                  />
                </div>

                {/* B2B Qualification Fields */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '1rem' }}>
                  <div>
                    <label htmlFor="inq-buyer-type" style={{ display: 'block', fontSize: '0.82rem', color: 'var(--color-text-secondary)', marginBottom: '0.35rem' }}>
                      Buyer Organization Type
                    </label>
                    <select
                      id="inq-buyer-type"
                      value={formData.buyer_type}
                      onChange={(e) => setFormData({ ...formData, buyer_type: e.target.value })}
                      style={{ width: '100%', padding: '0.7rem 0.85rem', backgroundColor: 'rgba(8, 11, 24, 0.8)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFFFFF', fontSize: '0.88rem' }}
                    >
                      <option value="game_studio">Game Studio</option>
                      <option value="publisher">Publisher</option>
                      <option value="white_label_buyer">White-Label Buyer</option>
                      <option value="licensing_buyer">Licensing Buyer</option>
                      <option value="dev_company">Development Company</option>
                      <option value="investor_partner">Investor / Partner</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="inq-timeline" style={{ display: 'block', fontSize: '0.82rem', color: 'var(--color-text-secondary)', marginBottom: '0.35rem' }}>
                      Expected Timeline
                    </label>
                    <select
                      id="inq-timeline"
                      value={formData.expected_timeline}
                      onChange={(e) => setFormData({ ...formData, expected_timeline: e.target.value })}
                      style={{ width: '100%', padding: '0.7rem 0.85rem', backgroundColor: 'rgba(8, 11, 24, 0.8)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFFFFF', fontSize: '0.88rem' }}
                    >
                      <option value="immediate">Immediate (&lt; 1 Month)</option>
                      <option value="1-3 months">1–3 Months</option>
                      <option value="3-6 months">3–6 Months</option>
                      <option value="exploratory">Exploratory</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="inq-dm" style={{ display: 'block', fontSize: '0.82rem', color: 'var(--color-text-secondary)', marginBottom: '0.35rem' }}>
                      Decision Role
                    </label>
                    <select
                      id="inq-dm"
                      value={formData.decision_maker_status}
                      onChange={(e) => setFormData({ ...formData, decision_maker_status: e.target.value })}
                      style={{ width: '100%', padding: '0.7rem 0.85rem', backgroundColor: 'rgba(8, 11, 24, 0.8)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFFFFF', fontSize: '0.88rem' }}
                    >
                      <option value="decision_maker">Decision Maker</option>
                      <option value="evaluator">Technical Evaluator</option>
                      <option value="influencer">Team Lead / Advisor</option>
                      <option value="unknown">Prefer Not to Specify</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="inq-hosting" style={{ display: 'block', fontSize: '0.82rem', color: 'var(--color-text-secondary)', marginBottom: '0.35rem' }}>
                      Deployment Target
                    </label>
                    <select
                      id="inq-hosting"
                      value={formData.hosting_preference}
                      onChange={(e) => setFormData({ ...formData, hosting_preference: e.target.value })}
                      style={{ width: '100%', padding: '0.7rem 0.85rem', backgroundColor: 'rgba(8, 11, 24, 0.8)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFFFFF', fontSize: '0.88rem' }}
                    >
                      <option value="vps">Self-Hosted VPS</option>
                      <option value="managed_hosting">Managed Cloud</option>
                      <option value="private_infra">Private Infrastructure</option>
                      <option value="undecided">Undecided</option>
                    </select>
                  </div>
                </div>

                {/* Message */}
                <div>
                  <label htmlFor="inq-msg" style={{ display: 'block', fontSize: '0.85rem', color: 'var(--color-text-secondary)', marginBottom: '0.4rem' }}>
                    Message & Launch Timeline *
                  </label>
                  <textarea
                    id="inq-msg"
                    required
                    rows={4}
                    placeholder="Tell us about your organization, anticipated launch timeline, deployment preferences, or specific architectural questions..."
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '0.75rem 1rem',
                      backgroundColor: 'rgba(8, 11, 24, 0.8)',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: 'var(--radius-sm)',
                      color: '#FFFFFF',
                      fontSize: '0.92rem',
                      resize: 'vertical'
                    }}
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
                  <Button
                    type="submit"
                    variant="cyan"
                    size="lg"
                    icon={Send}
                    disabled={submitting}
                  >
                    {submitting ? 'Submitting Inquiry...' : 'Submit Commercial Inquiry'}
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* 13. COMMERCIAL TRUST & TRANSPARENCY SECTION */}
      <section style={{ padding: '4.5rem 0', background: 'var(--bg-primary)', borderTop: '1px solid var(--border-subtle)' }}>
        <div className="app-container" style={{ maxWidth: '820px', textAlign: 'center' }}>
          <Badge variant="cyan" size="sm" style={{ marginBottom: '1rem' }}>
            COMMERCIAL TRANSPARENCY
          </Badge>
          <h2 style={{ fontSize: '1.8rem', color: '#FFFFFF', marginBottom: '1rem' }}>
            Direct Engineering Integrity
          </h2>
          <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.92rem', lineHeight: 1.7, marginBottom: '2rem' }}>
            We present real technical facts and verified architectural metrics. No manufactured corporate endorsements, fake customer reviews, or unverified claims. The code you test in our browser demo is the exact code delivered in your commercial handover.
          </p>
          <div className="flex justify-center gap-6 text-xs text-gray-400 font-mono">
            <span>Direct SLA: &lt; 24h</span>
            <span>•</span>
            <span>Direct Email: {content.contact_email}</span>
            <span>•</span>
            <span>Direct Phone: {content.contact_phone}</span>
          </div>
        </div>
      </section>

      {/* 14. FOOTER & COMPREHENSIVE NAVIGATION */}
      <footer
        style={{
          padding: '4.5rem 1.5rem 2.5rem 1.5rem',
          background: 'linear-gradient(180deg, var(--bg-secondary) 0%, #03050c 100%)',
          borderTop: '1px solid var(--border-subtle)'
        }}
      >
        <div className="app-container">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '3rem', marginBottom: '3rem' }}>
            <div>
              <Logo size="md" glow={true} showTagline={false} />
              <p style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', lineHeight: 1.6, marginTop: '1rem' }}>
                {content.tagline}
              </p>
              <div className="mt-4 text-xs text-gray-500 font-mono">
                Version {APP_VERSION} Commercial Release
              </div>
            </div>

            <div>
              <h4 className="text-sm font-bold text-white uppercase tracking-wider mb-3">Commercial</h4>
              <ul className="space-y-2 text-xs text-gray-400">
                <li><Link to="/demo" className="hover:text-cyan-400 transition-colors">Play Buyer Demo</Link></li>
                <li><Link to="/presentation" className="hover:text-cyan-400 transition-colors">Launch Presentation Deck</Link></li>
                <li><Link to="/brochure" className="hover:text-cyan-400 transition-colors">Printable Product Brochure</Link></li>
                <li><a href="#packages" className="hover:text-cyan-400 transition-colors">Licensing Package Tiers</a></li>
                <li><a href="#inquiry" className="hover:text-cyan-400 transition-colors">Submit Commercial Inquiry</a></li>
              </ul>
            </div>

            <div>
              <h4 className="text-sm font-bold text-white uppercase tracking-wider mb-3">Product & Engine</h4>
              <ul className="space-y-2 text-xs text-gray-400">
                <li><Link to="/play" className="hover:text-cyan-400 transition-colors">Launch Full 3D Game</Link></li>
                <li><Link to="/product" className="hover:text-cyan-400 transition-colors">Technical Specifications</Link></li>
                <li><a href="#worlds" className="hover:text-cyan-400 transition-colors">The 4 Story Worlds</a></li>
                <li><a href="#gallery" className="hover:text-cyan-400 transition-colors">Screenshot Gallery</a></li>
                <li><a href="#specs" className="hover:text-cyan-400 transition-colors">Browser Requirements</a></li>
              </ul>
            </div>

            <div>
              <h4 className="text-sm font-bold text-white uppercase tracking-wider mb-3">Enterprise Access</h4>
              <ul className="space-y-2 text-xs text-gray-400">
                <li><Link to="/admin/login" className="hover:text-cyan-400 transition-colors">Admin Panel Login</Link></li>
                <li><Link to="/login" className="hover:text-cyan-400 transition-colors">Player Portal Sign In</Link></li>
                <li><Link to="/register" className="hover:text-cyan-400 transition-colors">Create Player Account</Link></li>
                <li><span className="text-gray-500">Contact: {content.contact_email}</span></li>
              </ul>
            </div>
          </div>

          <div style={{ borderTop: '1px solid rgba(255, 255, 255, 0.08)', paddingTop: '2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
            <div>
              © {new Date().getFullYear()} {content.hero_title}. All Rights Reserved. Commercial Handover Package.
            </div>
            <div style={{ display: 'flex', gap: '1.5rem' }}>
              <span className="text-gray-500">React 19 + Three.js + Laravel 12</span>
              <span className="text-gray-500">Contract-Defined Licensing</span>
            </div>
          </div>
        </div>
      </footer>

    </div>
  );
}

// Helper icon
function LockIcon(props) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  );
}
