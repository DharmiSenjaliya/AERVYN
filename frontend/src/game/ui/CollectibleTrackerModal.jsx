import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  BookOpen,
  Compass,
  Key,
  Shield,
  X,
  CheckCircle2,
  Lock,
  Layers,
  Award
} from 'lucide-react';
import SideMissionManager from '../systems/SideMissionManager';
import GameState from '../engine/GameState';
import AudioSystem from '../systems/AudioSystem';

export default function CollectibleTrackerModal({ isOpen, onClose }) {
  const [activeWorld, setActiveWorld] = useState('world_1');
  const [collectibles, setCollectibles] = useState([]);
  const [categories, setCategories] = useState({});
  const [worldSummary, setWorldSummary] = useState(null);
  const [selectedItem, setSelectedItem] = useState(null);
  const [filterCategory, setFilterCategory] = useState('all');

  useEffect(() => {
    if (!isOpen) return;

    AudioSystem.playInteract?.();
    const loadData = async () => {
      const data = await SideMissionManager.fetchCollectibles(activeWorld);
      if (data?.collectibles) {
        setCollectibles(data.collectibles);
        setCategories(data.categories || {});
        if (data.collectibles.length > 0) {
          setSelectedItem(data.collectibles[0]);
        }
      }

      const summary = await SideMissionManager.fetchWorldCompletion();
      if (summary?.worlds) {
        setWorldSummary(summary.worlds[activeWorld] || null);
      }
    };

    loadData();
  }, [isOpen, activeWorld]);

  if (!isOpen) return null;

  const worlds = [
    { id: 'world_1', label: 'World 1: The Lost Kingdom' },
    { id: 'world_2', label: 'World 2: The Broken Present' },
    { id: 'world_3', label: 'World 3: The Fractured Future' },
    { id: 'world_final', label: 'Final Chapter: Zero Horizon' }
  ];

  const filteredItems = collectibles.filter((c) => {
    if (filterCategory === 'all') return true;
    return c.category === filterCategory;
  });

  const getRarityBadge = (rarity) => {
    switch (rarity) {
      case 'legendary':
        return { color: '#F5B942', label: 'Legendary', bg: 'rgba(245, 185, 66, 0.15)' };
      case 'rare':
        return { color: '#C084FC', label: 'Rare', bg: 'rgba(192, 132, 252, 0.15)' };
      default:
        return { color: '#38BDF8', label: 'Common', bg: 'rgba(56, 189, 248, 0.15)' };
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(5, 7, 15, 0.88)',
        backdropFilter: 'blur(12px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 920,
        padding: '1rem',
        animation: 'fadeIn 0.2s ease'
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="glass-panel-heavy cyber-border"
        style={{
          width: '100%',
          maxWidth: '960px',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          borderRadius: 'var(--radius-md)',
          border: '1px solid rgba(0, 217, 255, 0.4)',
          boxShadow: '0 0 40px rgba(0, 0, 0, 0.85), 0 0 25px rgba(0, 217, 255, 0.15)',
          overflow: 'hidden'
        }}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '1.25rem 1.75rem',
            borderBottom: '1px solid var(--border-subtle)',
            background: 'rgba(15, 23, 42, 0.95)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '8px',
                background: 'rgba(0, 217, 255, 0.15)',
                border: '1px solid var(--border-cyan)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--color-cyan)'
              }}
            >
              <Sparkles size={20} />
            </div>
            <div>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#FFFFFF', margin: 0 }}>
                TIMELINE COLLECTIBLES & ARTIFACTS
              </h2>
              <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                Track Chrono Shards, Memory Fragments, Ancient Relics, and Timeline Echoes
              </div>
            </div>
          </div>

          <button
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--color-text-muted)',
              cursor: 'pointer',
              padding: '4px'
            }}
          >
            <X size={20} />
          </button>
        </div>

        {/* World Tabs */}
        <div
          style={{
            display: 'flex',
            gap: '0.4rem',
            padding: '0.65rem 1.75rem',
            borderBottom: '1px solid var(--border-subtle)',
            background: 'rgba(10, 15, 30, 0.75)',
            overflowX: 'auto'
          }}
        >
          {worlds.map((w) => (
            <button
              key={w.id}
              onClick={() => setActiveWorld(w.id)}
              style={{
                padding: '0.45rem 0.9rem',
                borderRadius: 'var(--radius-xs)',
                fontSize: '0.78rem',
                fontWeight: 700,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                background: activeWorld === w.id ? 'linear-gradient(135deg, rgba(22, 140, 255, 0.25), rgba(0, 217, 255, 0.2))' : 'rgba(255, 255, 255, 0.03)',
                color: activeWorld === w.id ? 'var(--color-cyan)' : 'var(--color-text-muted)',
                border: activeWorld === w.id ? '1px solid var(--border-cyan)' : '1px solid transparent'
              }}
            >
              {w.label}
            </button>
          ))}
        </div>

        {/* World Progress Summary Bar */}
        {worldSummary && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '0.75rem 1.75rem',
              background: 'rgba(22, 30, 53, 0.4)',
              borderBottom: '1px solid var(--border-subtle)'
            }}
          >
            <div style={{ display: 'flex', gap: '1.5rem', fontSize: '0.8rem', color: '#CBD5E1' }}>
              <div>
                <span style={{ color: 'var(--color-text-muted)' }}>Chrono Shards: </span>
                <span style={{ color: '#00D9FF', fontWeight: 700 }}>
                  {worldSummary.collectibles?.shards?.completed || 0} / {worldSummary.collectibles?.shards?.total || 0}
                </span>
              </div>
              <div>
                <span style={{ color: 'var(--color-text-muted)' }}>Memory Fragments: </span>
                <span style={{ color: '#C084FC', fontWeight: 700 }}>
                  {worldSummary.collectibles?.memories?.completed || 0} / {worldSummary.collectibles?.memories?.total || 0}
                </span>
              </div>
              <div>
                <span style={{ color: 'var(--color-text-muted)' }}>Ancient Relics: </span>
                <span style={{ color: '#F5B942', fontWeight: 700 }}>
                  {worldSummary.collectibles?.relics?.completed || 0} / {worldSummary.collectibles?.relics?.total || 0}
                </span>
              </div>
              <div>
                <span style={{ color: 'var(--color-text-muted)' }}>Secrets: </span>
                <span style={{ color: '#10B981', fontWeight: 700 }}>
                  {worldSummary.secrets?.completed || 0} / {worldSummary.secrets?.total || 0}
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                World Mastery:
              </span>
              <span style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--color-gold)' }}>
                {worldSummary.completion_percent || 0}%
              </span>
            </div>
          </div>
        )}

        {/* Main Grid: Collectibles Grid & Details */}
        <div style={{ display: 'grid', gridTemplateColumns: '360px 1fr', flex: 1, minHeight: 0 }}>
          {/* Collectibles Grid */}
          <div
            style={{
              overflowY: 'auto',
              borderRight: '1px solid var(--border-subtle)',
              padding: '1rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.5rem'
            }}
          >
            {filteredItems.map((item) => {
              const isSelected = selectedItem?.id === item.id;
              const isCollected = item.is_collected;
              const rarityConfig = getRarityBadge(item.rarity);

              return (
                <div
                  key={item.id}
                  onClick={() => {
                    AudioSystem.playInteract?.();
                    setSelectedItem(item);
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '0.75rem 0.9rem',
                    borderRadius: 'var(--radius-sm)',
                    cursor: 'pointer',
                    background: isSelected ? 'rgba(0, 217, 255, 0.12)' : 'rgba(255, 255, 255, 0.03)',
                    border: isSelected ? '1px solid var(--border-cyan)' : '1px solid var(--border-subtle)',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                    {isCollected ? (
                      <CheckCircle2 size={16} color="#10B981" />
                    ) : (
                      <Lock size={15} color="var(--color-text-muted)" />
                    )}
                    <div>
                      <div style={{ fontSize: '0.82rem', fontWeight: 600, color: isCollected ? '#FFFFFF' : 'var(--color-text-muted)' }}>
                        {isCollected ? item.name : 'Uncollected Artifact'}
                      </div>
                      <div style={{ fontSize: '0.7rem', color: rarityConfig.color }}>
                        {item.category?.replace('_', ' ')}
                      </div>
                    </div>
                  </div>

                  <span
                    style={{
                      fontSize: '0.65rem',
                      padding: '2px 6px',
                      borderRadius: '8px',
                      background: rarityConfig.bg,
                      color: rarityConfig.color,
                      fontWeight: 700,
                      textTransform: 'uppercase'
                    }}
                  >
                    {rarityConfig.label}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Details Pane */}
          <div style={{ padding: '1.75rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {selectedItem ? (
              <>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                    <span
                      style={{
                        fontSize: '0.7rem',
                        fontWeight: 700,
                        padding: '2px 8px',
                        borderRadius: '10px',
                        background: selectedItem.is_collected ? 'rgba(16, 185, 129, 0.15)' : 'rgba(255, 255, 255, 0.06)',
                        color: selectedItem.is_collected ? '#10B981' : 'var(--color-text-muted)',
                        border: '1px solid rgba(255, 255, 255, 0.1)',
                        textTransform: 'uppercase'
                      }}
                    >
                      {selectedItem.is_collected ? 'DISCOVERED' : 'UNCOLLECTED'}
                    </span>
                    <span style={{ fontSize: '0.75rem', color: 'var(--color-gold)' }}>
                      +{selectedItem.xp_reward || 30} XP
                    </span>
                  </div>

                  <h3 style={{ fontSize: '1.35rem', fontWeight: 700, color: '#FFFFFF', marginBottom: '0.5rem' }}>
                    {selectedItem.is_collected ? selectedItem.name : 'Unknown Artifact'}
                  </h3>

                  <p style={{ fontSize: '0.85rem', color: '#CBD5E1', lineHeight: 1.5 }}>
                    {selectedItem.is_collected
                      ? selectedItem.description
                      : 'Search the environment to discover this hidden temporal collectible.'}
                  </p>
                </div>

                {/* Lore Fragment Box */}
                {selectedItem.is_collected && selectedItem.story_text && (
                  <div
                    style={{
                      padding: '1rem',
                      borderRadius: 'var(--radius-sm)',
                      background: 'rgba(168, 85, 247, 0.08)',
                      border: '1px solid rgba(168, 85, 247, 0.25)',
                      fontStyle: 'italic',
                      color: '#E2E8F0',
                      fontSize: '0.85rem',
                      lineHeight: 1.6
                    }}
                  >
                    &ldquo;{selectedItem.story_text}&rdquo;
                  </div>
                )}

                {/* Location Clue */}
                <div
                  style={{
                    padding: '0.85rem 1rem',
                    borderRadius: 'var(--radius-sm)',
                    background: 'rgba(22, 30, 53, 0.5)',
                    border: '1px solid var(--border-subtle)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.65rem'
                  }}
                >
                  <Compass size={18} color="var(--color-cyan)" />
                  <div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>
                      Location Clue
                    </div>
                    <div style={{ fontSize: '0.82rem', color: '#FFFFFF' }}>
                      {selectedItem.location_hint || 'Deep within the timeline boundaries'}
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--color-text-muted)' }}>
                Select an artifact to examine its temporal provenance.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
