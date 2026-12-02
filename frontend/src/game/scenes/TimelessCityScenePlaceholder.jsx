import React, { useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import { Float } from '@react-three/drei';
import { useBranding } from '../../context/BrandingContext';
import GameState from '../engine/GameState';
import AudioSystem from '../systems/AudioSystem';
import { getExpansionAudioHooks } from '../content/ContentRegistry';

/**
 * AERVYN v1.2 World Framework Scene Hook: THE TIMELESS CITY
 * Lazy-loaded placeholder proving reusable Three.js/R3F lighting, fog, audio,
 * mobile touch compatibility, and white-label theme integration without adding
 * overhead to the v1.0/v1.1 base campaign. Not shipped playable DLC geometry.
 */
export default function TimelessCityScenePlaceholder({ worldConfig = null, onExit = null }) {
  const { branding } = useBranding() || {};
  const primaryColor = branding?.primary_color || worldConfig?.lighting_profile?.accent_light_color || '#38BDF8';
  const accentColor = branding?.accent_color || worldConfig?.lighting_profile?.key_light_color || '#F5B942';
  const fogColor = worldConfig?.weather_profile?.fog_color || '#0F172A';

  useEffect(() => {
    const audioHooks = getExpansionAudioHooks(worldConfig);
    try {
      AudioSystem.init?.();
      if (AudioSystem.setMusicState) {
        AudioSystem.setMusicState('EXPLORATION');
      }
    } catch {
      // Audio hook initialization fails closed silently when muted/unfocused
    }

    return () => {
      GameState.setState({ interactionPrompt: null });
    };
  }, [worldConfig]);

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        minHeight: '360px',
        background: '#050816',
        borderRadius: '12px',
        overflow: 'hidden',
        border: `1px solid ${primaryColor}44`,
      }}
    >
      <Canvas camera={{ position: [0, 4, 12], fov: 50 }}>
        <color attach="background" args={['#050816']} />
        <fog attach="fog" args={[fogColor, 6, 30]} />
        <ambientLight intensity={worldConfig?.lighting_profile?.ambient_intensity ?? 0.5} color="#312E81" />
        <pointLight position={[5, 8, 5]} intensity={2.2} color={accentColor} />
        <pointLight position={[-6, 3, -4]} intensity={1.8} color={primaryColor} />

        {/* Ancient Stone Plinth Placeholder */}
        <mesh position={[0, -1.2, 0]} receiveShadow>
          <cylinderGeometry args={[4.5, 5.2, 0.8, 24]} />
          <meshStandardMaterial color="#1E293B" roughness={0.75} metalness={0.25} />
        </mesh>

        {/* Suspended Temporal Clock Ring Concept Hook */}
        <Float speed={1.5} rotationIntensity={0.4} floatIntensity={0.6}>
          <mesh position={[0, 1.4, 0]} rotation={[0.4, 0.2, 0]}>
            <torusGeometry args={[2.1, 0.08, 16, 64]} />
            <meshStandardMaterial color={primaryColor} emissive={primaryColor} emissiveIntensity={0.8} metalness={0.8} />
          </mesh>
          <mesh position={[0, 1.4, 0]}>
            <octahedronGeometry args={[0.65, 0]} />
            <meshStandardMaterial color={accentColor} emissive={accentColor} emissiveIntensity={0.7} wireframe />
          </mesh>
        </Float>
      </Canvas>

      {/* Transparent Honest Status HUD Overlay */}
      <div
        style={{
          position: 'absolute',
          inset: '12px 12px auto 12px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: '12px',
          pointerEvents: 'none',
          flexWrap: 'wrap',
        }}
      >
        <div
          style={{
            background: 'rgba(6, 9, 19, 0.85)',
            border: `1px solid ${primaryColor}55`,
            borderRadius: '8px',
            padding: '10px 14px',
            maxWidth: '420px',
            pointerEvents: 'auto',
          }}
        >
          <div style={{ fontSize: '11px', letterSpacing: '0.1em', color: accentColor, fontWeight: 700 }}>
            WORLD FRAMEWORK PREVIEW — INTEGRATION PLACEHOLDER
          </div>
          <div style={{ fontSize: '15px', fontWeight: 700, color: '#F8FAFC', marginTop: '2px' }}>
            {worldConfig?.name || 'THE TIMELESS CITY'}
          </div>
          <div style={{ fontSize: '12px', color: '#94A3B8', marginTop: '4px' }}>
            Modular R3F scene hook active ({branding?.product_name || 'AERVYN'}). Full commercial geometry, textures, voice, and enemy spawns remain pending content production.
          </div>
        </div>

        {onExit && (
          <button
            type="button"
            onClick={onExit}
            style={{
              pointerEvents: 'auto',
              background: '#0F172A',
              color: '#F8FAFC',
              border: `1px solid ${primaryColor}`,
              borderRadius: '8px',
              padding: '8px 14px',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Exit Preview
          </button>
        )}
      </div>
    </div>
  );
}
