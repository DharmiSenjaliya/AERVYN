import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Play, Video } from 'lucide-react';
import Logo from '../../components/common/Logo';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import CinematicTrailerPlayer from '../../game/cinematics/CinematicTrailerPlayer';
import { useAudio } from '../../context/AudioContext';
import { useBranding } from '../../context/BrandingContext';
import api from '../../services/api';

/**
 * Focused Game Worlds & Trailer Showcase (/showcase)
 * Clean game-first showcase without B2B sales tables, pricing grids, FAQ walls, or inquiry forms.
 */
export default function LandingPage() {
  const { playClick, playPortal } = useAudio();
  const { branding } = useBranding();

  const [content, setContent] = useState({
    tagline: branding?.tagline || 'CHANGE THE PAST. SURVIVE THE PRESENT. DISCOVER THE FUTURE.',
    intro_text:
      'Traverse four fractured timelines, master the Chrono Keystone, and confront The Chronarch in a full 3D third-person adventure.',
    trailer_title: 'In-Engine 3D Trailer',
    trailer_subtitle: 'Real-time WebGL flythrough rendered directly from the AERVYN 3D engine.',
    trailer_default_cut: 'main',
    world_1_desc:
      'Ancient stone fortresses, overgrown mystic sanctums, and forgotten catacombs where the first Chrono Keystone was forged.',
    world_2_desc:
      'A decaying urban metropolis caught in temporal tremors. Maneuver across collapsed transit corridors and rewire corrupted circuits.',
    world_3_desc:
      'A neon-lit cybernetic bastion suspended above an energy abyss. Synchronize quantum nodes and confront The Chronarch.',
    world_4_desc:
      'Floating celestial platforms adrift at the convergence of all timelines. Master the Zero Horizon and seal reality’s fate.'
  });

  useEffect(() => {
    api
      .get('/config/product-content')
      .then((res) => {
        const cms = res.data?.content || res.data?.data;
        if (cms) {
          setContent((prev) => ({
            ...prev,
            ...cms,
            tagline: cms.hero_tagline || cms.tagline || prev.tagline,
            intro_text: cms.hero_intro || cms.intro_text || prev.intro_text
          }));
        }
      })
      .catch(() => {
        // Fallback cleanly to default content
      });
  }, [branding]);

  const worlds = [
    {
      id: 'world-1',
      title: 'World 1: The Lost Kingdom',
      epoch: 'Past Era • Year -840',
      image: '/assets/screenshots/world-1-lost-kingdom.png',
      description: content.world_1_desc,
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
      border: 'var(--border-purple)',
      tag: 'Cyber Citadel',
      color: '#a78bfa'
    },
    {
      id: 'world-4',
      title: 'Final Chapter: The Last Timeline',
      epoch: 'Dimensional Rift • Zero Horizon',
      image: '/assets/screenshots/world-final-last-timeline.png',
      description: content.world_4_desc,
      border: 'var(--border-cyan)',
      tag: 'Final Convergence',
      color: '#38ef7d'
    }
  ];

  return (
    <div>
      {/* Compact Game Hero Banner */}
      <section
        style={{
          padding: '4.5rem 1.5rem 3.5rem 1.5rem',
          textAlign: 'center',
          background:
            'radial-gradient(circle at 50% 35%, rgba(22, 140, 255, 0.16) 0%, rgba(112, 71, 255, 0.08) 40%, rgba(6, 9, 19, 0.98) 80%)'
        }}
      >
        <div style={{ maxWidth: '820px', margin: '0 auto' }}>
          <div style={{ marginBottom: '1.25rem' }}>
            <Logo size="xl" glow={true} showTagline={false} />
          </div>

          <h1
            style={{
              fontSize: 'clamp(1.35rem, 3.2vw, 2rem)',
              letterSpacing: '0.12em',
              textTransform: 'uppercase',
              fontWeight: 800,
              marginBottom: '0.85rem',
              color: '#FFFFFF'
            }}
          >
            {content.tagline}
          </h1>

          <p
            style={{
              fontSize: '1rem',
              color: 'var(--color-text-secondary)',
              lineHeight: 1.6,
              maxWidth: '660px',
              margin: '0 auto 1.75rem auto'
            }}
          >
            {content.intro_text}
          </p>

          <div style={{ display: 'flex', justifyContent: 'center', gap: '0.85rem', flexWrap: 'wrap' }}>
            <Link to="/play" onClick={() => { playPortal(); playClick(); }}>
              <Button variant="cyan" size="lg" icon={Play} style={{ fontWeight: 800 }}>
                PLAY GAME
              </Button>
            </Link>

            <a href="#trailer" onClick={() => { playPortal(); playClick(); }}>
              <Button variant="outline" size="lg" icon={Video}>
                WATCH TRAILER
              </Button>
            </a>
          </div>
        </div>
      </section>

      {/* 4 Playable Timelines */}
      <section
        id="worlds"
        style={{
          padding: '4rem 0',
          background: 'var(--bg-secondary)',
          borderTop: '1px solid var(--border-subtle)'
        }}
      >
        <div className="app-container">
          <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
            <Badge variant="cyan" size="sm" style={{ marginBottom: '0.75rem' }}>
              4 PLAYABLE TIMELINES
            </Badge>
            <h2 style={{ fontSize: '1.85rem', color: '#FFFFFF' }}>Explore Every Era</h2>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
              gap: '1.25rem'
            }}
          >
            {worlds.map((world) => (
              <Card
                key={world.id}
                padding="0"
                style={{ overflow: 'hidden', borderColor: world.border }}
              >
                <img
                  src={world.image}
                  alt={world.title}
                  style={{ width: '100%', height: '165px', objectFit: 'cover', display: 'block' }}
                />
                <div style={{ padding: '1.1rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem' }}>
                    <span style={{ fontSize: '0.7rem', fontWeight: 700, color: world.color, textTransform: 'uppercase' }}>
                      {world.epoch}
                    </span>
                    <Badge variant="violet" size="sm">{world.tag}</Badge>
                  </div>
                  <h3 style={{ fontSize: '1.05rem', color: '#FFFFFF', marginBottom: '0.45rem' }}>
                    {world.title}
                  </h3>
                  <p style={{ fontSize: '0.84rem', color: 'var(--color-text-secondary)', lineHeight: 1.5, margin: 0 }}>
                    {world.description}
                  </p>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* In-Engine 3D Trailer */}
      <section
        id="trailer"
        style={{
          padding: '4rem 0',
          background: 'var(--bg-primary)',
          borderTop: '1px solid var(--border-subtle)'
        }}
      >
        <div className="app-container">
          <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
            <h2 style={{ fontSize: '1.75rem', color: '#FFFFFF', marginBottom: '0.5rem' }}>
              {content.trailer_title}
            </h2>
            <p style={{ fontSize: '0.92rem', color: 'var(--color-text-muted)' }}>
              {content.trailer_subtitle}
            </p>
          </div>
          <CinematicTrailerPlayer defaultCut={content.trailer_default_cut || 'main'} />
        </div>
      </section>
    </div>
  );
}
