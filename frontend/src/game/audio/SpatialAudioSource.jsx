import React, { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import AudioMixer from './AudioMixer';
import AudioManager from './AudioManager';

/**
 * AERVYN: Echoes of Time - Spatial Audio Source (R3F Component)
 * Dynamically modulates gain using smooth inverse-exponential distance attenuation
 * between the source position and the active camera / player listener.
 */
export default function SpatialAudioSource({
  position = [0, 0, 0],
  maxDistance = 24,
  rolloff = 1.6,
  type = 'hum', // 'waterfall' | 'portal' | 'electrical' | 'hum'
  baseVolume = 0.12
}) {
  const { camera } = useThree();
  const nodesRef = useRef(null);

  useEffect(() => {
    const ctx = AudioMixer.getContext();
    if (!ctx) return;

    try {
      const channel = AudioMixer.getChannel('ambient');
      const gainNode = ctx.createGain();
      gainNode.gain.setValueAtTime(0.001, ctx.currentTime);
      gainNode.connect(channel);

      let osc = null;
      let filter = null;

      if (type === 'portal') {
        osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(82.4, ctx.currentTime); // E2
        filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(320, ctx.currentTime);
        osc.connect(filter);
        filter.connect(gainNode);
        osc.start();
      } else if (type === 'electrical') {
        osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(60.0, ctx.currentTime); // 60Hz mains hum
        filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(450, ctx.currentTime);
        osc.connect(filter);
        filter.connect(gainNode);
        osc.start();
      } else {
        // Waterfall / Water stream rushing tone
        osc = ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(140.0, ctx.currentTime);
        filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(260, ctx.currentTime);
        osc.connect(filter);
        filter.connect(gainNode);
        osc.start();
      }

      nodesRef.current = { gainNode, osc, filter };
    } catch {}

    return () => {
      if (nodesRef.current) {
        try {
          nodesRef.current.osc?.stop();
          nodesRef.current.gainNode?.disconnect();
        } catch {}
        nodesRef.current = null;
      }
    };
  }, [type]);

  useFrame(() => {
    if (!nodesRef.current || !camera) return;
    const ctx = AudioMixer.getContext();
    if (!ctx || AudioMixer.isMuted) return;

    const distGain = AudioManager.calculateSpatialGain(
      position,
      camera.position,
      maxDistance,
      rolloff
    );

    const targetVol = baseVolume * distGain;
    nodesRef.current.gainNode.gain.setValueAtTime(targetVol, ctx.currentTime);
  });

  return null;
}
