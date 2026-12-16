import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { isWebGLAvailable } from '../engine/GraphicsQualityManager';
import { useBranding } from '../../context/BrandingContext';

/**
 * Real-time Three.js atmospheric temporal embers & cosmic dust layered cleanly
 * over the official AERVYN key-art backdrop with subtle camera sway.
 */
function TemporalAtmosphereParticles({ pointerRef }) {
  const cyanRef = useRef();
  const goldRef = useRef();

  const { cyanPositions, goldPositions, cyanCount, goldCount } = useMemo(() => {
    const cCount = 130;
    const gCount = 70;
    const cPos = new Float32Array(cCount * 3);
    const gPos = new Float32Array(gCount * 3);

    for (let i = 0; i < cCount; i += 1) {
      const i3 = i * 3;
      cPos[i3] = (((i * 79) % 200) / 100 - 1) * 9.5;
      cPos[i3 + 1] = (((i * 43) % 200) / 100 - 1) * 5.2;
      cPos[i3 + 2] = -((i * 19) % 60) * 0.12 - 1.0;
    }

    for (let i = 0; i < gCount; i += 1) {
      const i3 = i * 3;
      gPos[i3] = (((i * 97) % 200) / 100 - 1) * 7.5;
      gPos[i3 + 1] = (((i * 61) % 200) / 100 - 1) * 4.5;
      gPos[i3 + 2] = -((i * 23) % 50) * 0.1 - 0.8;
    }

    return {
      cyanPositions: cPos,
      goldPositions: gPos,
      cyanCount: cCount,
      goldCount: gCount
    };
  }, []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const px = pointerRef.current?.x || 0;
    const py = pointerRef.current?.y || 0;

    state.camera.position.x = THREE.MathUtils.lerp(state.camera.position.x, px * 0.35, dt * 2.5);
    state.camera.position.y = THREE.MathUtils.lerp(state.camera.position.y, py * 0.2, dt * 2.5);
    state.camera.lookAt(0, 0, -4);

    if (cyanRef.current) {
      const attr = cyanRef.current.geometry.attributes.position;
      for (let i = 0; i < cyanCount; i += 1) {
        let y = attr.getY(i) + dt * (0.16 + (i % 5) * 0.04);
        const x = attr.getX(i) + Math.sin(t * 0.6 + i) * dt * 0.06;
        if (y > 5.4) y = -5.4;
        attr.setXY(i, x, y);
      }
      attr.needsUpdate = true;
    }

    if (goldRef.current) {
      const attr = goldRef.current.geometry.attributes.position;
      for (let i = 0; i < goldCount; i += 1) {
        let y = attr.getY(i) + dt * (0.22 + (i % 4) * 0.05);
        if (y > 4.8) y = -4.8;
        attr.setY(i, y);
      }
      attr.needsUpdate = true;
    }
  });

  return (
    <>
      <points ref={cyanRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={cyanCount}
            array={cyanPositions}
            itemSize={3}
          />
        </bufferGeometry>
        <pointsMaterial
          color="#7DD3FC"
          size={0.075}
          transparent
          opacity={0.78}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          sizeAttenuation
        />
      </points>

      <points ref={goldRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={goldCount}
            array={goldPositions}
            itemSize={3}
          />
        </bufferGeometry>
        <pointsMaterial
          color="#F5B942"
          size={0.09}
          transparent
          opacity={0.85}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          sizeAttenuation
        />
      </points>
    </>
  );
}

/**
 * Full-Viewport AAA Key-Art + Live WebGL Particle Title Backdrop.
 * Showcases the official AERVYN artwork seamlessly without crude geometric props.
 */
export default function TitleBackdrop3D({ children, onPointerMove: externalPointerMove }) {
  const { branding } = useBranding();
  const pointerRef = useRef({ x: 0, y: 0 });
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const [contextLost, setContextLost] = useState(false);
  const [isPortrait, setIsPortrait] = useState(() =>
    typeof window !== 'undefined' ? window.innerHeight > window.innerWidth : false
  );
  const webglReady = useMemo(() => isWebGLAvailable(), []);

  useEffect(() => {
    const updateOrientation = () => {
      setIsPortrait(window.innerHeight > window.innerWidth);
    };
    window.addEventListener('resize', updateOrientation);
    return () => window.removeEventListener('resize', updateOrientation);
  }, []);

  const isWhiteLabel = branding?.white_label_enabled;
  const artSrc = isWhiteLabel && branding?.logo_url ? branding.logo_url : '/assets/aervyn-logo.png';

  const handlePointerMove = (e) => {
    const x = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
    const y = -((e.clientY / Math.max(1, window.innerHeight)) * 2 - 1);
    pointerRef.current = { x, y };
    setParallax({ x: x * -10, y: y * 6 });
    externalPointerMove?.(e);
  };

  return (
    <div
      onPointerMove={handlePointerMove}
      style={{
        position: 'fixed',
        inset: 0,
        width: '100%',
        height: '100%',
        zIndex: 0,
        backgroundColor: '#060913',
        overflow: 'hidden'
      }}
    >
      {/* Ambient Blurred Fill (creates seamless atmospheric sky/depth in portrait viewports) */}
      {isPortrait && (
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: '-32px',
            backgroundImage: `url("${artSrc}")`,
            backgroundSize: 'cover',
            backgroundPosition: 'center 28%',
            filter: 'blur(26px) brightness(0.45) saturate(1.2)',
            transform: 'scale(1.08)'
          }}
        />
      )}

      {/* Full-Bleed Official AERVYN Key Art (Cover on desktop/landscape, Clean Framed Fit on portrait) */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: isPortrait ? '3.5rem 0 auto 0' : '-24px',
          height: isPortrait ? '56%' : undefined,
          backgroundImage: `url("${artSrc}")`,
          backgroundSize: isPortrait ? 'contain' : 'cover',
          backgroundPosition: isPortrait ? 'center center' : 'center 32%',
          backgroundRepeat: 'no-repeat',
          transform: `translate3d(${parallax.x}px, ${parallax.y}px, 0) scale(${isPortrait ? 1.01 : 1.03})`,
          transition: 'transform 0.25s ease-out',
          filter: 'brightness(0.94) contrast(1.05)',
          WebkitMaskImage: isPortrait
            ? 'linear-gradient(180deg, transparent 0%, #000 12%, #000 84%, transparent 100%)'
            : undefined,
          maskImage: isPortrait
            ? 'linear-gradient(180deg, transparent 0%, #000 12%, #000 84%, transparent 100%)'
            : undefined
        }}
      />

      {/* Cinematic Edge & Bottom Gradient Framing so UI reads effortlessly */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          background:
            'radial-gradient(circle at 50% 38%, rgba(6, 9, 19, 0.04) 0%, rgba(6, 9, 19, 0.32) 60%, rgba(5, 8, 17, 0.82) 100%), linear-gradient(180deg, rgba(5, 8, 17, 0.55) 0%, rgba(5, 8, 17, 0.04) 24%, rgba(5, 8, 17, 0.14) 58%, rgba(5, 8, 17, 0.94) 88%, rgba(5, 8, 17, 0.99) 100%)'
        }}
      />

      {/* Transparent WebGL Canvas Layer: Floating Temporal Embers */}
      {webglReady && !contextLost && (
        <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
          <Canvas
            dpr={[1, 1.5]}
            camera={{ position: [0, 0, 5.8], fov: 50, near: 0.1, far: 40 }}
            gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
            onCreated={({ gl }) => {
              gl.setClearColor(0x000000, 0);
              gl.domElement.addEventListener('webglcontextlost', (ev) => {
                ev.preventDefault();
                setContextLost(true);
              });
            }}
          >
            <TemporalAtmosphereParticles pointerRef={pointerRef} />
          </Canvas>
        </div>
      )}

      {children}
    </div>
  );
}
