import { Component, useEffect, useState, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import AssetLoader from './AssetLoader';
import { getAssetUrl } from './ProductionAssetRegistry';
import useGraphicsSettings from '../engine/useGraphicsSettings';

class ModelLoadErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return this.props.fallback || null;
    }
    return this.props.children;
  }
}

function LoadedProductionModel({
  url,
  scale = 1,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  castShadow = true,
  receiveShadow = true,
  lodDistance = 85,
  onClipsLoaded = null,
  onModelReady = null,
  fallback = null
}) {
  const graphics = useGraphicsSettings();
  const { camera } = useThree();
  const groupRef = useRef();
  const [instanceScene, setInstanceScene] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;

    AssetLoader.loadGLTF(url)
      .then((asset) => {
        if (cancelled) return;
        const cloned = AssetLoader.cloneModelScene(asset.scene);
        AssetLoader.normalizeModelMaterials(cloned, {
          castShadow: Boolean(castShadow && graphics.shadows),
          receiveShadow,
          anisotropy: graphics.anisotropy || 4,
          envMapIntensity: 1.05,
          url
        });
        setInstanceScene(cloned);
        if (onClipsLoaded && Array.isArray(asset.animations)) {
          onClipsLoaded(asset.animations, cloned);
        }
        if (onModelReady) {
          onModelReady(cloned, asset.animations || []);
        }
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });

    return () => {
      cancelled = true;
      setInstanceScene((prev) => {
        if (prev) AssetLoader.disposeObject3D(prev);
        return null;
      });
    };
  }, [url, castShadow, receiveShadow, graphics.shadows, graphics.anisotropy, onClipsLoaded, onModelReady]);

  // Distance LOD culling so distant models do not waste GPU skinning/draw calls on mobile
  const tempPosRef = useRef(new THREE.Vector3());
  useFrame(() => {
    if (!groupRef.current || !lodDistance) return;
    groupRef.current.getWorldPosition(tempPosRef.current);
    const maxDist = lodDistance * (graphics.drawDistanceMultiplier || 1);
    groupRef.current.visible = camera.position.distanceTo(tempPosRef.current) <= maxDist;
  });

  if (failed) {
    return fallback;
  }
  if (!instanceScene) {
    return fallback;
  }

  return (
    <group ref={groupRef} position={position} rotation={rotation} scale={scale}>
      <primitive object={instanceScene} />
    </group>
  );
}

/**
 * Reusable Production 3D Model Component
 * Resolves verified .glb/.gltf models from ProductionAssetRegistry (or explicit `modelUrl`).
 * Automatically keeps the high-craft procedural PBR fallback active whenever a production binary
 * is missing, failed, or still pending acquisition.
 */
export default function ProductionModel({
  assetKey = null,
  modelUrl = null,
  fallback = null,
  ...rest
}) {
  const resolvedUrl = getAssetUrl(assetKey, modelUrl);

  if (!resolvedUrl) {
    return fallback;
  }

  return (
    <ModelLoadErrorBoundary fallback={fallback}>
      <LoadedProductionModel key={resolvedUrl} url={resolvedUrl} fallback={fallback} {...rest} />
    </ModelLoadErrorBoundary>
  );
}
