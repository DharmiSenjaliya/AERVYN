/**
 * AERVYN: Echoes of Time - Custom Temporal Shader Materials
 * Lightweight, performant Three.js ShaderMaterials for water surfaces,
 * holographic terminals, temporal ripples, energy pulses, and time echo silhouettes.
 */

import * as THREE from 'three';

/**
 * 1. Animated Water Surface Material
 * Simulates gentle dual-frequency wave displacement, flow ripples, and specular foam.
 */
export function createWaterMaterial({
  color = '#0E3A5A',
  deepColor = '#061826',
  foamColor = '#70B8FF',
  flowSpeed = 0.8,
  opacity = 0.82
} = {}) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(color) },
      uDeepColor: { value: new THREE.Color(deepColor) },
      uFoamColor: { value: new THREE.Color(foamColor) },
      uFlowSpeed: { value: flowSpeed },
      uOpacity: { value: opacity }
    },
    vertexShader: `
      uniform float uTime;
      uniform float uFlowSpeed;
      varying vec2 vUv;
      varying float vWave;
      varying vec3 vNormalVec;

      void main() {
        vUv = uv;
        vNormalVec = normalMatrix * normal;
        
        // Superimposed sinusoidal wave displacement
        float wave1 = sin(position.x * 1.5 + uTime * uFlowSpeed * 1.2) * 0.12;
        float wave2 = cos(position.z * 1.2 + uTime * uFlowSpeed * 0.9) * 0.08;
        float totalWave = wave1 + wave2;
        vWave = totalWave;

        vec3 newPos = position;
        newPos.y += totalWave;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(newPos, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform vec3 uDeepColor;
      uniform vec3 uFoamColor;
      uniform float uOpacity;
      varying vec2 vUv;
      varying float vWave;
      varying vec3 vNormalVec;

      void main() {
        // Blend deep and shallow colors based on wave crests
        float mixFactor = smoothstep(-0.15, 0.15, vWave);
        vec3 finalColor = mix(uDeepColor, uColor, mixFactor);

        // Add subtle foam on peaks
        float foam = smoothstep(0.12, 0.18, vWave);
        finalColor = mix(finalColor, uFoamColor, foam * 0.7);

        // Fresnel specular rim
        float fresnel = pow(1.0 - abs(dot(vNormalVec, vec3(0.0, 1.0, 0.0))), 2.5);
        finalColor += uFoamColor * fresnel * 0.25;

        gl_FragColor = vec4(finalColor, uOpacity);
      }
    `,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false
  });
}

/**
 * 2. Temporal Anomaly & Distortion Material
 * Concentric energy ripple field with chromatic shimmer for time anomalies.
 */
export function createTemporalDistortionMaterial({
  color = '#7047FF',
  fringeColor = '#00D9FF',
  opacity = 0.65
} = {}) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(color) },
      uFringeColor: { value: new THREE.Color(fringeColor) },
      uOpacity: { value: opacity }
    },
    vertexShader: `
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vNormalVec;
      varying vec3 vViewPos;

      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        vNormalVec = normalMatrix * normal;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uColor;
      uniform vec3 uFringeColor;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vNormalVec;
      varying vec3 vViewPos;

      void main() {
        vec2 center = vUv - vec2(0.5);
        float dist = length(center);

        // Concentric ripple rings moving outward
        float ripple = sin(dist * 24.0 - uTime * 3.5);
        float ring = smoothstep(0.3, 0.7, ripple);

        // Fresnel edge glow
        vec3 normal = normalize(vNormalVec);
        vec3 viewDir = normalize(vViewPos);
        float fresnel = pow(1.0 - abs(dot(normal, viewDir)), 2.0);

        // Blend primary anomaly color with fringe chromatic accent
        vec3 col = mix(uColor, uFringeColor, ring * 0.6 + fresnel * 0.4);
        float alpha = (ring * 0.5 + fresnel * 0.8) * uOpacity;

        gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
      }
    `,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
}

/**
 * 3. Hologram Terminal Material
 * Scanlines, subtle flickers, and cybernetic opacity for World 2 terminals.
 */
export function createHologramMaterial({
  color = '#00E5FF',
  scanlines = 40.0,
  opacity = 0.75
} = {}) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(color) },
      uScanlines: { value: scanlines },
      uOpacity: { value: opacity }
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalVec;

      void main() {
        vUv = uv;
        vNormalVec = normalMatrix * normal;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uColor;
      uniform float uScanlines;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vNormalVec;

      void main() {
        // Horizontal animated scanlines
        float scanline = sin(vUv.y * uScanlines + uTime * 6.0) * 0.5 + 0.5;

        // Subtle random flicker
        float flicker = sin(uTime * 18.0) * 0.08 + 0.92;

        vec3 col = uColor * (0.8 + scanline * 0.35) * flicker;
        float alpha = (0.35 + scanline * 0.45) * uOpacity;

        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
}

/**
 * 4. Time Echo Shimmer Material
 * Ghostly temporal silhouette rendered during time rewind and memory echoes.
 */
export function createTimeEchoMaterial({
  color = '#38BDF8',
  edgeColor = '#A855F7',
  opacity = 0.5
} = {}) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(color) },
      uEdgeColor: { value: new THREE.Color(edgeColor) },
      uOpacity: { value: opacity }
    },
    vertexShader: `
      varying vec3 vNormalVec;
      varying vec3 vViewDir;

      void main() {
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewDir = normalize(-mvPos.xyz);
        vNormalVec = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uColor;
      uniform vec3 uEdgeColor;
      uniform float uOpacity;
      varying vec3 vNormalVec;
      varying vec3 vViewDir;

      void main() {
        float fresnel = pow(1.0 - max(dot(vNormalVec, vViewDir), 0.0), 2.2);
        float pulse = sin(uTime * 4.0) * 0.15 + 0.85;

        vec3 col = mix(uColor, uEdgeColor, fresnel);
        float alpha = (fresnel * 0.75 + 0.15) * pulse * uOpacity;

        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
}
