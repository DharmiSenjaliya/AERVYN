import { useEffect, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import GameDebugStore from './GameDebugStore';

/**
 * Inside-Canvas Three.js Render & Graphics Telemetry Probe (DEV-ONLY)
 * Measures genuine FPS, frame times, gl.info draw calls/triangles/memory,
 * and runs on-demand live material/texture/lighting diagnostics across the active scene.
 */
export default function SceneDebugProbe() {
  const { gl, scene, camera } = useThree();
  const [active, setActive] = useState(() => GameDebugStore.isDev && GameDebugStore.enabled);
  const accumRef = useRef({ frames: 0, timeMs: 0, lastFrameMs: 16.67 });

  useEffect(() => {
    if (!GameDebugStore.isDev) return undefined;
    const unsub = GameDebugStore.subscribe((snap) => {
      setActive(snap.enabled);
    });

    const scanSceneGraphics = () => {
      let totalMeshes = 0;
      let texturedMeshes = 0;
      let missingTextureCount = 0;
      let lightsCount = 0;
      let shadowCasters = 0;
      const warnings = [];

      scene?.traverse((obj) => {
        if (obj.isLight) {
          lightsCount += 1;
          if (obj.castShadow) shadowCasters += 1;
        }
        if (!obj.isMesh) return;
        totalMeshes += 1;
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        let hasValidTex = false;

        mats.forEach((mat) => {
          if (!mat) {
            warnings.push(`Null material on mesh "${obj.name || 'unnamed'}"`);
            return;
          }
          ['map', 'normalMap', 'roughnessMap', 'aoMap', 'metalnessMap'].forEach((slot) => {
            const tex = mat[slot];
            if (tex && tex.isTexture) {
              hasValidTex = true;
              if (!tex.image || (tex.image instanceof HTMLImageElement && !tex.image.complete)) {
                missingTextureCount += 1;
                warnings.push(`Incomplete texture in ${slot} on "${obj.name || 'mesh'}"`);
              }
            }
          });
        });

        if (hasValidTex) texturedMeshes += 1;
      });

      GameDebugStore.setGraphicsReport({
        totalMeshes,
        texturedMeshes,
        missingTextureCount,
        lightsCount,
        shadowCasters,
        materialWarnings: warnings.slice(0, 8)
      });
    };

    window.addEventListener('aervyn:debug-scan-graphics', scanSceneGraphics);
    return () => {
      unsub();
      window.removeEventListener('aervyn:debug-scan-graphics', scanSceneGraphics);
    };
  }, [scene]);

  useFrame((_, rawDelta) => {
    if (!active || !GameDebugStore.isDev) return;

    const ms = Math.min(rawDelta, 0.25) * 1000;
    const acc = accumRef.current;
    acc.frames += 1;
    acc.timeMs += ms;
    acc.lastFrameMs = ms;

    if (acc.timeMs >= 250) {
      const avgMs = acc.timeMs / Math.max(1, acc.frames);
      const fps = Math.round(1000 / Math.max(0.5, avgMs));
      const info = gl?.info;
      const heapBytes = typeof performance !== 'undefined' && performance.memory ? performance.memory.usedJSHeapSize : null;

      GameDebugStore.updateMetrics({
        fps,
        frameTimeMs: Number(acc.lastFrameMs.toFixed(2)),
        avgFrameMs: Number(avgMs.toFixed(2)),
        heapUsedMb: heapBytes ? Number((heapBytes / (1024 * 1024)).toFixed(1)) : null,
        drawCalls: info?.render?.calls ?? 0,
        triangles: info?.render?.triangles ?? 0,
        geometries: info?.memory?.geometries ?? 0,
        textures: info?.memory?.textures ?? 0,
        programs: info?.programs?.length ?? 0,
        cameraPosition: camera
          ? [Number(camera.position.x.toFixed(2)), Number(camera.position.y.toFixed(2)), Number(camera.position.z.toFixed(2))]
          : [0, 0, 0]
      });

      acc.frames = 0;
      acc.timeMs = 0;
    }
  });

  return null;
}
