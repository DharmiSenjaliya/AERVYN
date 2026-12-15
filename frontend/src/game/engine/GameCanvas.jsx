import { useState, Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import LoadingScreen from '../../components/common/LoadingScreen';
import useGraphicsSettings from './useGraphicsSettings';
import { isWebGLAvailable } from './GraphicsQualityManager';
import { SceneLifecycleController, WebGLFallback } from './ScenePerformanceHelper';
import GameErrorBoundary from './GameErrorBoundary';
import SceneDebugProbe from '../debug/SceneDebugProbe';
import DesktopControls from '../controls/DesktopControls';
import GameState from './GameState';

/**
 * Reusable 3D Game Canvas Shell
 * - ACESFilmicToneMapping, sRGB outputColorSpace, and PCFSoftShadowMap
 * - Dynamic DPR, anti-aliasing, shadow map, and GPU lifecycle management
 * - WebGL detection, context-loss recovery, and pointer-lock activation
 */
export default function GameCanvas({
  worldId = 'world_1',
  loadingMessage = 'Assembling 3D World...',
  backgroundColor = '#7AA2C4',
  children
}) {
  const graphics = useGraphicsSettings();
  const [contextLost, setContextLost] = useState(false);

  if (!isWebGLAvailable() || contextLost) {
    return (
      <WebGLFallback
        title={contextLost ? '3D Graphics Context Interrupted' : undefined}
        onRetry={() => setContextLost(false)}
      />
    );
  }

  const handleCanvasPointerDown = (e) => {
    if (GameState.getState().currentScene !== 'playing') return;
    if (e.pointerType === 'mouse' || !('ontouchstart' in window)) {
      DesktopControls.requestPointerLock(e.currentTarget);
    }
  };

  return (
    <div
      className="aervyn-game-canvas-wrap"
      onPointerDown={handleCanvasPointerDown}
      style={{
        width: '100%',
        height: '100%',
        position: 'relative',
        touchAction: 'none',
        overscrollBehavior: 'none'
      }}
    >
      <GameErrorBoundary scope={`World:${worldId}`}>
        <Suspense fallback={<LoadingScreen worldId={worldId} message={loadingMessage} />}>
          <Canvas
            key={graphics.antialias ? 'webgl-aa' : 'webgl-noaa'}
            shadows={graphics.shadows ? { type: THREE.PCFSoftShadowMap } : false}
            dpr={graphics.dpr}
            gl={{
              antialias: graphics.antialias,
              powerPreference: graphics.powerPreference,
              toneMapping: THREE.ACESFilmicToneMapping,
              toneMappingExposure: graphics.toneMappingExposure,
              outputColorSpace: THREE.SRGBColorSpace
            }}
            style={{ background: backgroundColor, touchAction: 'none' }}
          >
            <SceneLifecycleController onContextLost={() => setContextLost(true)} />
            {import.meta.env.DEV && <SceneDebugProbe />}
            {children}
          </Canvas>
        </Suspense>
      </GameErrorBoundary>
    </div>
  );
}
