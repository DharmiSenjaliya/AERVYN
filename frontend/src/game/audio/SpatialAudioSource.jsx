import { useEffect, useId, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import AudioMixer from './AudioMixer';
import AudioManager from './AudioManager';
import SpatialAudioManager from './SpatialAudioManager';

/**
 * AERVYN: Echoes of Time - Positional 3D Spatial Audio Emitter
 * Combines Web Audio HRTF PannerNode stereo positioning with smooth distance rolloff,
 * pauses cleanly when gameplay is not active, and cleans up GPU/Audio nodes on unmount.
 */
export default function SpatialAudioSource({
  position = [0, 0, 0],
  maxDistance = 24,
  rolloff = 1.6,
  type = 'hum', // 'waterfall' | 'portal' | 'electrical' | 'birds' | 'wind_ruins' | 'mechanism' | 'crypt_crystal' | 'hum'
  baseVolume = 0.12
}) {
  const emitterId = useId();
  const { camera } = useThree();
  const nodesRef = useRef(null);

  useEffect(() => {
    const ctx = AudioMixer.getContext();
    if (!ctx) return undefined;

    SpatialAudioManager.registerEmitter(emitterId, { type, position, maxDistance });

    try {
      const channel = AudioMixer.getChannel('ambient');
      const gainNode = ctx.createGain();
      gainNode.gain.setValueAtTime(0.001, ctx.currentTime);

      const panner = SpatialAudioManager.createPanner(ctx, position, maxDistance, rolloff);
      if (panner) {
        gainNode.connect(panner);
        panner.connect(channel);
      } else {
        gainNode.connect(channel);
      }

      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();

      if (type === 'portal') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(82.4, ctx.currentTime);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(320, ctx.currentTime);
      } else if (type === 'electrical') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(60.0, ctx.currentTime);
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(450, ctx.currentTime);
      } else if (type === 'birds') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1650.0, ctx.currentTime);
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(1950, ctx.currentTime);
      } else if (type === 'mechanism' || type === 'crypt_crystal') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(type === 'crypt_crystal' ? 293.66 : 146.83, ctx.currentTime);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(620, ctx.currentTime);
      } else if (type === 'wind_ruins') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(98.0, ctx.currentTime);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(210, ctx.currentTime);
      } else {
        // Waterfall / rushing water stream tone
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(140.0, ctx.currentTime);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(260, ctx.currentTime);
      }

      osc.connect(filter);
      filter.connect(gainNode);
      osc.start();

      nodesRef.current = { gainNode, panner, osc, filter };
    } catch {
      // Ignore headless or suspended context initialization
    }

    return () => {
      SpatialAudioManager.unregisterEmitter(emitterId);
      if (nodesRef.current) {
        try {
          nodesRef.current.osc?.stop();
          nodesRef.current.panner?.disconnect();
          nodesRef.current.gainNode?.disconnect();
        } catch {
          // Ignore teardown errors
        }
        nodesRef.current = null;
      }
    };
  }, [emitterId, type, maxDistance, rolloff, position]);

  useFrame((state) => {
    if (!nodesRef.current || !camera) return;
    const ctx = AudioMixer.getContext();
    if (!ctx) return;

    SpatialAudioManager.syncListenerFromCamera(camera);

    if (!SpatialAudioManager.shouldPlaySpatial()) {
      nodesRef.current.gainNode.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.08);
      return;
    }

    // Subtle organic modulation on bird chirps & ancient ruins wind
    if (type === 'birds') {
      const chirp = Math.max(0, Math.sin(state.clock.elapsedTime * 2.1));
      nodesRef.current.osc.frequency.setTargetAtTime(1650 + chirp * 620, ctx.currentTime, 0.05);
    }

    const distGain = AudioManager.calculateSpatialGain(position, camera.position, maxDistance, rolloff);
    const targetVol = Math.max(0.0001, baseVolume * distGain);
    nodesRef.current.gainNode.gain.setTargetAtTime(targetVol, ctx.currentTime, 0.06);
  });

  return null;
}
