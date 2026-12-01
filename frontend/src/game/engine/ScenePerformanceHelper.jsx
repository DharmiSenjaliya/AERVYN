import React, { useEffect, useRef } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';
import useGraphicsSettings from './useGraphicsSettings';
import GraphicsQualityManager from './GraphicsQualityManager';
import Logo from '../../components/common/Logo';
import Button from '../../components/common/Button';

/**
 * Inside-Canvas Three.js Resource Lifecycle, Anisotropy, & Memory Disposal Controller
 * - Applies maxAnisotropy to textures dynamically based on graphics preset
 * - Disposes GPU geometries, materials, and textures cleanly on world scene unmount
 * - Configures WebGL context-loss recovery listeners
 */
export function SceneLifecycleController({ onContextLost = null }) {
  const { scene, gl, camera } = useThree();
  const graphics = useGraphicsSettings();
  const graphicsRef = useRef(graphics);
  graphicsRef.current = graphics;

  // Apply draw distance & texture anisotropy when graphics profile updates
  useEffect(() => {
    if (camera) {
      camera.far = graphics.cameraFar || 140;
      camera.updateProjectionMatrix();
    }

    const maxAniso = Math.min(
      graphics.anisotropy || 4,
      gl?.capabilities?.getMaxAnisotropy ? gl.capabilities.getMaxAnisotropy() : 4
    );

    scene?.traverse((obj) => {
      if (obj.isMesh && obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((mat) => {
          ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap'].forEach((slot) => {
            if (mat[slot] && mat[slot].isTexture) {
              mat[slot].anisotropy = maxAniso;
              mat[slot].needsUpdate = true;
            }
          });
        });
      }
    });
  }, [scene, gl, camera, graphics.anisotropy, graphics.cameraFar]);

  // Handle WebGL context lost / restored events & dispose scene GPU buffers on unmount
  useEffect(() => {
    const domElement = gl?.domElement;
    const handleLost = (e) => {
      e.preventDefault();
      if (onContextLost) onContextLost();
    };

    if (domElement) {
      domElement.addEventListener('webglcontextlost', handleLost, false);
    }

    return () => {
      if (domElement) {
        domElement.removeEventListener('webglcontextlost', handleLost, false);
      }

      // Traverse and dispose geometries, materials, and textures to eliminate memory leaks across world switches
      if (scene) {
        scene.traverse((obj) => {
          if (obj.geometry && typeof obj.geometry.dispose === 'function') {
            obj.geometry.dispose();
          }
          if (obj.material) {
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            mats.forEach((mat) => {
              if (!mat) return;
              Object.keys(mat).forEach((prop) => {
                const value = mat[prop];
                if (value && typeof value === 'object' && typeof value.dispose === 'function') {
                  value.dispose();
                }
              });
              if (typeof mat.dispose === 'function') {
                mat.dispose();
              }
            });
          }
        });
      }
    };
  }, [scene, gl, onContextLost]);

  return null;
}

/**
 * Hardware Fallback Component when WebGL is disabled or context is lost
 */
export function WebGLFallback({
  title = 'WebGL 3D Acceleration Unavailable',
  reason = 'Your browser or hardware configuration does not currently have WebGL rendering enabled.',
  onRetry = () => window.location.reload()
}) {
  return (
    <div
      role="alert"
      style={{
        width: '100%',
        height: '100%',
        minHeight: '400px',
        backgroundColor: '#080B18',
        backgroundImage: 'radial-gradient(circle at center, rgba(0, 217, 255, 0.1) 0%, #080B18 70%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '2rem',
        textAlign: 'center',
        color: '#FFFFFF'
      }}
    >
      <div style={{ marginBottom: '1.25rem' }}>
        <Logo size="md" glow={true} showTagline={false} />
      </div>
      <div
        className="glass-panel"
        style={{
          maxWidth: '520px',
          padding: '2rem',
          borderColor: 'rgba(245, 185, 66, 0.4)'
        }}
      >
        <AlertTriangle size={36} color="#F5B942" style={{ margin: '0 auto 1rem auto' }} />
        <h2 style={{ fontSize: '1.35rem', color: '#FFFFFF', marginBottom: '0.75rem' }}>{title}</h2>
        <p style={{ fontSize: '0.9rem', color: 'var(--color-text-secondary)', lineHeight: 1.6, marginBottom: '1.5rem' }}>
          {reason}
        </p>
        <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <Button variant="cyan" size="md" icon={RefreshCw} onClick={onRetry}>
            Retry 3D Engine
          </Button>
          <a href="/">
            <Button variant="secondary" size="md" icon={Home}>
              Return Home
            </Button>
          </a>
        </div>
      </div>
    </div>
  );
}

export function isWebGLAvailable() {
  return GraphicsQualityManager.getCapabilities().webglSupported;
}
