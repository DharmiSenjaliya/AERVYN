import { useEffect, useState } from 'react';
import GameDebugStore from './GameDebugStore';
import GameState from '../engine/GameState';
import useGraphicsSettings from '../engine/useGraphicsSettings';

/**
 * Development-Only In-Game Diagnostic & Profiling Overlay
 * - Excluded cleanly from production builds (`if (!import.meta.env.DEV) return null`)
 * - Keyboard shortcuts: [F3] Toggle Overlay, [F4] Toggle Physics/Raycast Wireframes
 */
export default function GameDebugOverlay() {
  const [snap, setSnap] = useState(() => GameDebugStore.getSnapshot());
  const [gs, setGs] = useState(() => GameState.getState());
  const graphics = useGraphicsSettings();

  useEffect(() => {
    if (!import.meta.env.DEV) return undefined;

    const unsubDebug = GameDebugStore.subscribe(setSnap);
    const unsubGame = GameState.subscribe((state) => setGs({ ...state }));

    const onKeyDown = (e) => {
      if (e.key === 'F3') {
        e.preventDefault();
        GameDebugStore.toggleDebug();
      } else if (e.key === 'F4') {
        e.preventDefault();
        GameDebugStore.togglePhysicsColliders();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      unsubDebug();
      unsubGame();
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  if (!import.meta.env.DEV) return null;

  if (!snap.enabled) {
    return (
      <div
        style={{
          position: 'fixed',
          top: '0.45rem',
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 950,
          pointerEvents: 'auto'
        }}
      >
        <button
          type="button"
          onClick={() => GameDebugStore.toggleDebug(true)}
          style={{
            background: 'rgba(8, 11, 24, 0.72)',
            border: '1px solid rgba(56, 189, 248, 0.35)',
            color: '#94A3B8',
            fontSize: '0.64rem',
            fontFamily: 'monospace',
            padding: '0.2rem 0.45rem',
            borderRadius: '4px',
            cursor: 'pointer'
          }}
          title="Open Dev Diagnostics [F3]"
        >
          DEV [F3]
        </button>
      </div>
    );
  }

  const m = snap.metrics;
  const g = snap.graphicsReport;
  const p = gs.player || {};
  const pPos = p.position || [0, 0, 0];
  const pVel = p.velocity || [0, 0, 0];

  return (
    <div
      data-testid="aervyn-dev-profiler"
      style={{
        position: 'fixed',
        top: '4.6rem',
        right: '0.75rem',
        width: '320px',
        maxHeight: '72vh',
        overflowY: 'auto',
        zIndex: 950,
        background: 'rgba(6, 10, 22, 0.9)',
        backdropFilter: 'blur(8px)',
        border: '1px solid rgba(56, 189, 248, 0.45)',
        borderRadius: '8px',
        padding: '0.65rem',
        color: '#E2E8F0',
        fontFamily: 'monospace',
        fontSize: '0.7rem',
        lineHeight: 1.45,
        pointerEvents: 'auto',
        boxShadow: '0 8px 28px rgba(0,0,0,0.6)'
      }}
    >
      {/* Header + Quick Controls */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem', borderBottom: '1px solid rgba(148,163,184,0.2)', paddingBottom: '0.35rem' }}>
        <strong style={{ color: '#38BDF8', fontSize: '0.74rem' }}>AERVYN DEV PROFILER</strong>
        <div style={{ display: 'flex', gap: '4px' }}>
          <button
            type="button"
            onClick={() => GameDebugStore.togglePhysicsColliders()}
            style={{
              background: snap.showPhysicsColliders ? '#10B981' : 'rgba(255,255,255,0.08)',
              color: snap.showPhysicsColliders ? '#061318' : '#E2E8F0',
              border: 'none',
              borderRadius: '3px',
              padding: '2px 5px',
              fontSize: '0.62rem',
              fontWeight: 700,
              cursor: 'pointer'
            }}
            title="Toggle Rapier + AABB Wireframes [F4]"
          >
            COLLIDERS [F4]
          </button>
          <button
            type="button"
            onClick={() => GameDebugStore.toggleDebug(false)}
            style={{
              background: 'rgba(239, 68, 68, 0.2)',
              color: '#FCA5A5',
              border: '1px solid rgba(239, 68, 68, 0.4)',
              borderRadius: '3px',
              padding: '2px 6px',
              fontSize: '0.62rem',
              cursor: 'pointer'
            }}
          >
            ✕
          </button>
        </div>
      </div>

      {/* Category Tabs */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '4px', marginBottom: '0.5rem' }}>
        {[
          ['perf', 'PERF'],
          ['physics', 'PHYS'],
          ['graphics', 'GFX'],
          ['logs', `LOGS(${snap.logs.length})`]
        ].map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => GameDebugStore.setTab(id)}
            style={{
              padding: '3px 4px',
              fontSize: '0.62rem',
              fontWeight: 700,
              borderRadius: '4px',
              border: 'none',
              cursor: 'pointer',
              background: snap.activeTab === id ? '#0284C7' : 'rgba(255,255,255,0.06)',
              color: snap.activeTab === id ? '#FFFFFF' : '#94A3B8'
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {snap.activeTab === 'perf' && (
        <div style={{ display: 'grid', gap: '3px' }}>
          <div>FPS: <strong style={{ color: m.fps >= 50 ? '#10B981' : m.fps >= 30 ? '#F59E0B' : '#EF4444' }}>{m.fps}</strong> (avg {m.avgFrameMs} ms | last {m.frameTimeMs} ms)</div>
          <div>Draw Calls: <strong style={{ color: '#38BDF8' }}>{m.drawCalls}</strong> | Tris: <strong>{m.triangles.toLocaleString()}</strong></div>
          <div>GPU Mem: Geometries <strong>{m.geometries}</strong> | Textures <strong>{m.textures}</strong> | Shaders <strong>{m.programs}</strong></div>
          <div>JS Heap: <strong>{m.heapUsedMb !== null ? `${m.heapUsedMb} MB` : 'N/A (Chromium only)'}</strong></div>
          <div style={{ marginTop: '4px', paddingTop: '4px', borderTop: '1px solid rgba(148,163,184,0.18)', color: '#94A3B8' }}>
            Preset: <span style={{ color: '#F5B942' }}>{String(graphics.quality).toUpperCase()}</span> | Shadow: {graphics.shadows ? `${graphics.shadowMapSize}px` : 'OFF'} | MSAA: {graphics.antialias ? 'ON' : 'OFF'}
          </div>
        </div>
      )}

      {snap.activeTab === 'physics' && (
        <div style={{ display: 'grid', gap: '3px' }}>
          <div>Scene: <strong style={{ color: '#38BDF8' }}>{gs.currentScene}</strong> | World: <strong>{gs.worldId}</strong> | Epoch: <strong style={{ color: '#F5B942' }}>{gs.currentEpoch || 'present'}</strong></div>
          <div>Mission Step: <strong>{gs.mission?.currentStep}/{gs.mission?.totalSteps}</strong></div>
          <div>Player Pos: <strong>[{pPos[0]?.toFixed(2)}, {pPos[1]?.toFixed(2)}, {pPos[2]?.toFixed(2)}]</strong></div>
          <div>Velocity: <strong>[{pVel[0]?.toFixed(2)}, {pVel[1]?.toFixed(2)}, {pVel[2]?.toFixed(2)}]</strong></div>
          <div>Grounded: <strong style={{ color: p.isGrounded ? '#10B981' : '#EF4444' }}>{p.isGrounded ? 'YES' : 'AIRBORNE'}</strong> | Anim: <strong>{p.animation || 'idle'}</strong></div>
          <div>Camera: <strong>[{m.cameraPosition.join(', ')}]</strong></div>
          <div style={{ marginTop: '4px', paddingTop: '4px', borderTop: '1px solid rgba(148,163,184,0.18)' }}>
            Rapier Bodies: <strong>{m.bodiesCount}</strong> | Colliders: <strong>{m.collidersCount}</strong> | AABBs: <strong>{m.staticAabbCount}</strong>
          </div>
        </div>
      )}

      {snap.activeTab === 'graphics' && (
        <div style={{ display: 'grid', gap: '4px' }}>
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent('aervyn:debug-scan-graphics'))}
            style={{
              background: 'rgba(56, 189, 248, 0.2)',
              border: '1px solid #38BDF8',
              color: '#E0F2FE',
              padding: '4px',
              borderRadius: '4px',
              cursor: 'pointer',
              fontWeight: 700
            }}
          >
            Run Live Scene Audit
          </button>
          <div>Meshes: <strong>{g.totalMeshes}</strong> (PBR Textured: <strong>{g.texturedMeshes}</strong>)</div>
          <div>Lights: <strong>{g.lightsCount}</strong> (Shadow Casters: <strong>{g.shadowCasters}</strong>)</div>
          <div>Missing Textures: <strong style={{ color: g.missingTextureCount > 0 ? '#EF4444' : '#10B981' }}>{g.missingTextureCount}</strong></div>
          {g.materialWarnings.length > 0 && (
            <div style={{ color: '#FCA5A5', fontSize: '0.62rem' }}>
              Warnings: {g.materialWarnings.join(' | ')}
            </div>
          )}
          <div style={{ color: '#94A3B8', fontSize: '0.62rem' }}>
            Assets Tracked: {g.assetRegistry.length} | Last Scan: {g.lastScanAt || 'Not scanned'}
          </div>
        </div>
      )}

      {snap.activeTab === 'logs' && (
        <div style={{ display: 'grid', gap: '4px' }}>
          <button
            type="button"
            onClick={() => GameDebugStore.clearLogs()}
            style={{
              background: 'rgba(255,255,255,0.08)',
              border: 'none',
              color: '#CBD5E1',
              padding: '3px 6px',
              borderRadius: '3px',
              cursor: 'pointer',
              justifySelf: 'end',
              fontSize: '0.62rem'
            }}
          >
            Clear Logs
          </button>
          {snap.logs.length === 0 ? (
            <div style={{ color: '#94A3B8' }}>No runtime warnings or diagnostics logged.</div>
          ) : (
            snap.logs.map((entry) => (
              <div
                key={entry.id}
                style={{
                  padding: '3px 4px',
                  borderLeft: `2px solid ${entry.level === 'error' ? '#EF4444' : entry.level === 'warn' ? '#F59E0B' : '#38BDF8'}`,
                  background: 'rgba(255,255,255,0.03)'
                }}
              >
                <span style={{ color: '#64748B' }}>[{entry.time}]</span> <strong>{entry.source}</strong>: {entry.message}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
