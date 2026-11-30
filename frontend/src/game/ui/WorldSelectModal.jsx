import React, { useState, useEffect } from 'react';
import {
  Globe,
  Lock,
  CheckCircle2,
  Play,
  RotateCcw,
  Sparkles,
  Layers,
  Award,
  ChevronRight,
  ShieldAlert,
  Flame,
  Star
} from 'lucide-react';
import Modal from '../../components/common/Modal';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import GameState from '../engine/GameState';
import AudioSystem from '../systems/AudioSystem';
import SaveSystem from '../systems/SaveSystem';

/**
 * AERVYN: Echoes of Time - World Select & Timeline Replay Modal
 * Displays Worlds 1-4 with live completion status, collectibles count,
 * mission progress, and dual-ending cinematic replay.
 */
export default function WorldSelectModal({
  isOpen,
  onClose = () => {},
  onSelectWorld = () => {},
  onReplayEnding = null
}) {
  const [selectedWorldKey, setSelectedWorldKey] = useState('world_1');
  const [saveSlotsData, setSaveSlotsData] = useState(null);
  const [loading, setLoading] = useState(false);

  // Fetch live save slots and world completion data
  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;
    async function loadData() {
      try {
        setLoading(true);
        const data = await SaveSystem.fetchSaveSlots();
        if (isMounted && data?.slots) {
          const currentSlot = data.slots.find((s) => s.slot_number === SaveSystem.getSlot()) || data.slots[0];
          setSaveSlotsData(currentSlot);
        }
      } catch (e) {
        console.warn('Could not load save slots data:', e);
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    loadData();
    return () => {
      isMounted = false;
    };
  }, [isOpen]);

  const activeSlot = SaveSystem.getSlot();

  const worldsConfig = [
    {
      id: 'world_1',
      title: 'World 1: The Lost Kingdom',
      epoch: 'Past — 1240 AD',
      color: '#00D9FF',
      gradient: 'linear-gradient(135deg, rgba(0, 217, 255, 0.15), rgba(22, 140, 255, 0.05))',
      borderColor: 'rgba(0, 217, 255, 0.35)',
      description: 'Explore the ancient courtyard, unlock the sunstone dials, and channel 3 Temporal Energy Fragments to awaken the Primordial Keystone.',
      collectibles: '3 Temporal Fragments',
      defaultCheckpoint: 'Castle Courtyard Entrance',
      unlocked: true, // World 1 is always unlocked
      completed: !!saveSlotsData?.worlds?.find((w) => w.world_id === 'world_1')?.is_completed
    },
    {
      id: 'world_2',
      title: 'World 2: The Broken Present',
      epoch: 'Present — 2026 AD',
      color: '#F5B942',
      gradient: 'linear-gradient(135deg, rgba(245, 185, 66, 0.15), rgba(239, 68, 68, 0.05))',
      borderColor: 'rgba(245, 185, 66, 0.35)',
      description: 'Traverse the shattered highway ruins, calibrate communications relays, and recover 3 Quantum Cores to stabilize the Central Time Core.',
      collectibles: '3 Quantum Cores',
      defaultCheckpoint: 'Shattered Highway Overlook',
      unlocked:
        saveSlotsData?.worlds?.find((w) => w.world_id === 'world_2')?.unlocked ??
        !!saveSlotsData?.worlds?.find((w) => w.world_id === 'world_1')?.is_completed,
      completed: !!saveSlotsData?.worlds?.find((w) => w.world_id === 'world_2')?.is_completed
    },
    {
      id: 'world_3',
      title: 'World 3: The Fractured Future',
      epoch: 'Future — 3140 AD',
      color: '#7047FF',
      gradient: 'linear-gradient(135deg, rgba(112, 71, 255, 0.18), rgba(0, 217, 255, 0.05))',
      borderColor: 'rgba(112, 71, 255, 0.35)',
      description: 'Ascend floating sky islands, navigate the temporal labyrinth switches, and defeat THE CHRONARCH in the Research Spire arena.',
      collectibles: '3 Chrono Shards',
      defaultCheckpoint: 'Landing Sky Island',
      unlocked:
        saveSlotsData?.worlds?.find((w) => w.world_id === 'world_3')?.unlocked ??
        !!saveSlotsData?.worlds?.find((w) => w.world_id === 'world_2')?.is_completed,
      completed: !!saveSlotsData?.worlds?.find((w) => w.world_id === 'world_3')?.is_completed
    },
    {
      id: 'world_final',
      title: 'Final Chapter: The Last Timeline',
      epoch: 'Zero Horizon — Year Zero',
      color: '#EC4899',
      gradient: 'linear-gradient(135deg, rgba(236, 72, 153, 0.18), rgba(245, 185, 66, 0.08))',
      borderColor: 'rgba(236, 72, 153, 0.45)',
      description: 'Cross the celestial bridge into the primordial void, synchronize all three epochs, and determine the sovereign fate of all reality.',
      collectibles: '3 Epoch Keystones',
      defaultCheckpoint: 'Zero Horizon Sanctum',
      unlocked:
        saveSlotsData?.worlds?.find((w) => w.world_id === 'world_final')?.unlocked ??
        !!saveSlotsData?.worlds?.find((w) => w.world_id === 'world_3')?.is_completed,
      completed: !!saveSlotsData?.campaign_completed
    }
  ];

  const campaignDone = !!saveSlotsData?.campaign_completed;
  const activeWorldObj = worldsConfig.find((w) => w.id === selectedWorldKey) || worldsConfig[0];

  const handleLaunch = (worldId) => {
    AudioSystem.playPortalActivate();
    GameState.setWorld(worldId);
    onSelectWorld(worldId);
    onClose();
  };

  const handleResetWorld = async (worldId) => {
    if (window.confirm(`Reset progress in ${activeWorldObj.title}? You will restart at the initial checkpoint of this world.`)) {
      AudioSystem.playInteract();
      GameState.setWorld(worldId);
      GameState.reset();
      onSelectWorld(worldId);
      onClose();
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="TIMELINE NAVIGATION & WORLD SELECT"
      size="xl"
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', textAlign: 'left' }}>
        {/* Header Summary */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '0.75rem 1rem',
            background: 'rgba(15, 23, 42, 0.65)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 'var(--radius-sm)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <Globe size={18} color="var(--color-cyan)" />
            <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#FFFFFF' }}>
              Active Save Slot: <strong style={{ color: 'var(--color-cyan)' }}>Slot {activeSlot}</strong>
            </span>
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>Completion:</span>
            <Badge variant="cyan" size="sm">
              {saveSlotsData?.completion_percentage || 0}%
            </Badge>
          </div>
        </div>

        {/* 4 World Cards Grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: '1rem'
          }}
        >
          {worldsConfig.map((world) => {
            const isSelected = selectedWorldKey === world.id;
            const isLocked = !world.unlocked;

            return (
              <div
                key={world.id}
                onClick={() => {
                  if (!isLocked) {
                    AudioSystem.playInteract();
                    setSelectedWorldKey(world.id);
                  }
                }}
                style={{
                  position: 'relative',
                  padding: '1.25rem',
                  borderRadius: 'var(--radius-sm)',
                  background: isSelected
                    ? world.gradient
                    : 'rgba(15, 23, 42, 0.6)',
                  border: isSelected
                    ? `2px solid ${world.color}`
                    : `1px solid ${world.borderColor}`,
                  boxShadow: isSelected ? `0 0 25px ${world.color}33` : 'none',
                  cursor: isLocked ? 'not-allowed' : 'pointer',
                  opacity: isLocked ? 0.5 : 1,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  minHeight: '210px',
                  transition: 'all 0.2s ease'
                }}
              >
                <div>
                  {/* Top Badges */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.65rem' }}>
                    <Badge variant={isSelected ? 'cyan' : 'default'} size="xs">
                      {world.epoch}
                    </Badge>

                    {world.completed ? (
                      <span style={{ display: 'flex', alignItems: 'center', gap: '3px', color: '#10B981', fontSize: '0.72rem', fontWeight: 700 }}>
                        <CheckCircle2 size={13} />
                        RESTORED
                      </span>
                    ) : isLocked ? (
                      <span style={{ display: 'flex', alignItems: 'center', gap: '3px', color: 'var(--color-text-muted)', fontSize: '0.72rem' }}>
                        <Lock size={12} />
                        LOCKED
                      </span>
                    ) : (
                      <span style={{ display: 'flex', alignItems: 'center', gap: '3px', color: 'var(--color-cyan)', fontSize: '0.72rem' }}>
                        <Sparkles size={12} />
                        UNLOCKED
                      </span>
                    )}
                  </div>

                  <h4 style={{ fontSize: '1rem', fontWeight: 700, color: '#FFFFFF', marginBottom: '0.4rem' }}>
                    {world.title}
                  </h4>

                  <p style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)', lineHeight: 1.45, marginBottom: '0.75rem' }}>
                    {world.description}
                  </p>
                </div>

                {/* Footer details */}
                <div style={{ borderTop: '1px solid rgba(255, 255, 255, 0.08)', paddingTop: '0.65rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)' }}>
                    {world.collectibles}
                  </span>

                  <span style={{ fontSize: '0.75rem', fontWeight: 600, color: world.color }}>
                    {isLocked ? 'Locked' : isSelected ? 'Selected' : 'Select'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Selected World Action Strip */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '1rem',
            background: 'rgba(15, 23, 42, 0.8)',
            border: '1px solid var(--border-cyan)',
            borderRadius: 'var(--radius-sm)',
            flexWrap: 'wrap',
            gap: '0.75rem'
          }}
        >
          <div>
            <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#FFFFFF' }}>
              {activeWorldObj.title}
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
              Initial Anchor: {activeWorldObj.defaultCheckpoint}
            </div>
          </div>

          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <Button
              variant="secondary"
              size="sm"
              icon={RotateCcw}
              disabled={!activeWorldObj.unlocked}
              onClick={() => handleResetWorld(activeWorldObj.id)}
            >
              Replay from Start
            </Button>

            <Button
              variant="cyan"
              size="sm"
              icon={Play}
              disabled={!activeWorldObj.unlocked}
              onClick={() => handleLaunch(activeWorldObj.id)}
            >
              Enter Timeline
            </Button>
          </div>
        </div>

        {/* Dual Ending Replay Section (Campaign Completion Bonus) */}
        {campaignDone && (
          <div
            style={{
              padding: '1.25rem',
              background: 'linear-gradient(135deg, rgba(236, 72, 153, 0.12), rgba(112, 71, 255, 0.12))',
              border: '1px solid rgba(236, 72, 153, 0.35)',
              borderRadius: 'var(--radius-sm)',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.75rem'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Star size={16} color="#EC4899" />
              <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#FFFFFF', letterSpacing: '0.05em' }}>
                DUAL ENDING REPLAY ARCHIVE
              </span>
              <Badge variant="gold" size="xs">CAMPAIGN COMPLETE</Badge>
            </div>

            <p style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)', lineHeight: 1.4 }}>
              As the Master of the Continuum, you may re-experience either sovereign destiny at any time:
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '0.75rem' }}>
              <div
                style={{
                  padding: '0.85rem',
                  background: 'rgba(15, 23, 42, 0.65)',
                  border: '1px solid rgba(0, 217, 255, 0.3)',
                  borderRadius: 'var(--radius-xs)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.5rem'
                }}
              >
                <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--color-cyan)' }}>
                  Ending A: Timeline Restoration
                </div>
                <div style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)' }}>
                  Restore the original historical continuum, sealing the rift and returning each era to natural peace.
                </div>
                <Button
                  variant="secondary"
                  size="xs"
                  icon={Play}
                  onClick={() => {
                    if (onReplayEnding) onReplayEnding('ending_a');
                    else handleLaunch('world_final');
                  }}
                >
                  Replay Ending A
                </Button>
              </div>

              <div
                style={{
                  padding: '0.85rem',
                  background: 'rgba(15, 23, 42, 0.65)',
                  border: '1px solid rgba(236, 72, 153, 0.3)',
                  borderRadius: 'var(--radius-xs)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.5rem'
                }}
              >
                <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#EC4899' }}>
                  Ending B: Timeline Transcendence
                </div>
                <div style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)' }}>
                  Weave all three eras into a luminous synthetic singularity where mortals control the flow of eternity.
                </div>
                <Button
                  variant="secondary"
                  size="xs"
                  icon={Play}
                  onClick={() => {
                    if (onReplayEnding) onReplayEnding('ending_b');
                    else handleLaunch('world_final');
                  }}
                >
                  Replay Ending B
                </Button>
              </div>
            </div>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.25rem' }}>
          <Button variant="secondary" size="sm" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </Modal>
  );
}
