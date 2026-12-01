import React from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Play, Sparkles, Monitor } from 'lucide-react';
import CinematicTrailerPlayer from '../../game/cinematics/CinematicTrailerPlayer';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';

/**
 * Dedicated Cinematic Trailer Showcase Page (/trailer)
 * Hosts the real-time WebGL 3D Cinematic Trailer with 3 cuts (Main, Teaser, Buyer Showcase)
 * Also supports ?cut=main|teaser|buyer&act=world_1|world_2|world_3|world_final&clean=1 for direct scene inspection.
 */
export default function TrailerPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialCut = searchParams.get('cut') || 'main';
  const focusAct = searchParams.get('act') || null;
  const cleanMode = searchParams.get('clean') === '1';

  if (cleanMode) {
    return (
      <div style={{ width: '100vw', height: '100vh', backgroundColor: '#040611', overflow: 'hidden' }}>
        <CinematicTrailerPlayer
          initialCut={initialCut}
          focusWorld={focusAct}
          autoPlay={Boolean(focusAct)}
          cleanStage={true}
          onExploreDemo={() => navigate('/demo')}
        />
      </div>
    );
  }

  return (
    <div style={{ padding: '2.5rem 0 5rem 0', backgroundColor: 'var(--bg-primary)' }}>
      <div className="app-container" style={{ maxWidth: '1080px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.75rem' }}>
          <div>
            <Badge variant="cyan" size="sm" style={{ marginBottom: '0.5rem' }}>
              IN-ENGINE REAL-TIME 3D SHOWCASE
            </Badge>
            <h1 style={{ fontSize: 'clamp(1.6rem, 3.2vw, 2.4rem)', color: '#FFFFFF', margin: 0 }}>
              AERVYN: ECHOES OF TIME — Official Trailer
            </h1>
          </div>
          <Link to="/">
            <Button variant="secondary" size="sm" icon={ArrowLeft}>
              Back to Product Showcase
            </Button>
          </Link>
        </div>

        <CinematicTrailerPlayer
          initialCut={initialCut}
          focusWorld={focusAct}
          autoPlay={Boolean(focusAct)}
          onExploreDemo={() => navigate('/demo')}
        />

        <div
          className="glass-panel"
          style={{
            marginTop: '2rem',
            padding: '1.5rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '1rem'
          }}
        >
          <div>
            <h2 style={{ fontSize: '1.1rem', color: '#FFFFFF', margin: '0 0 0.25rem 0' }}>
              Ready to evaluate the live gameplay directly?
            </h2>
            <p style={{ fontSize: '0.86rem', color: 'var(--color-text-muted)', margin: 0 }}>
              Every scene shown above executes natively inside standard modern browsers using Three.js and Web Audio.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            <Link to="/demo">
              <Button variant="cyan" size="sm" icon={Play}>
                Play Interactive Demo
              </Button>
            </Link>
            <Link to="/presentation">
              <Button variant="outline" size="sm" icon={Monitor}>
                Buyer Presentation
              </Button>
            </Link>
            <Link to="/buyer-demo">
              <Button variant="ghost" size="sm" icon={Sparkles}>
                Buyer Demo Room
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
