import React, { useState, useEffect } from 'react';
import {
  BookOpen,
  Shield,
  Globe,
  Award,
  Lock,
  CheckCircle2,
  X,
  Search,
  Sparkles,
  Clock,
  Flame,
  Zap,
  HelpCircle
} from 'lucide-react';
import Logo from '../../components/common/Logo';
import Badge from '../../components/common/Badge';
import GameState from '../engine/GameState';
import AudioSystem from '../systems/AudioSystem';
import { LORE_CATEGORIES } from '../story/LoreManager';
import StoryState from '../story/StoryState';

const CATEGORY_ICONS = {
  characters: Shield,
  worlds: Globe,
  artifacts: Sparkles,
  timeline: Clock,
  chronarch: Flame,
  temporal_events: Zap,
  mysteries: HelpCircle,
  endings: Award
};

export default function StoryJournalModal({ isOpen, onClose }) {
  const [activeTab, setActiveTab] = useState('characters');
  const [unlockedIds, setUnlockedIds] = useState([]);
  const [selectedEntry, setSelectedEntry] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const syncState = () => {
      const state = GameState.getState();
      const storyFlags = state.storyFlags || [];
      const worldId = state.worldId;

      // Automatically unlock world progress entries
      const autoUnlocked = Array.from(StoryState.unlockedLore);
      if (worldId === 'world_2' || worldId === 'world_3' || worldId === 'world_final') {
        autoUnlocked.push('world_broken_present', 'char_kael', 'artifact_quantum_cores', 'event_subway_anomaly');
      }
      if (worldId === 'world_3' || worldId === 'world_final') {
        autoUnlocked.push('world_fractured_future', 'char_orion', 'artifact_chrono_shards', 'lore_chronarch_stasis');
      }
      if (worldId === 'world_final') {
        autoUnlocked.push('world_zero_horizon', 'char_aethel', 'mystery_origin_of_core');
      }
      if (state.endingSelected === 'restore' || storyFlags.includes('chose_ending_a')) {
        autoUnlocked.push('ending_restoration_lore');
      }
      if (state.endingSelected === 'new_timeline' || storyFlags.includes('chose_ending_b')) {
        autoUnlocked.push('ending_new_continuum_lore');
      }

      setUnlockedIds(Array.from(new Set(autoUnlocked)));
    };

    syncState();
    const unsub = GameState.subscribe(syncState);
    const unsubStory = StoryState.subscribe(syncState);
    return () => {
      unsub();
      unsubStory();
    };
  }, [isOpen]);

  // Handle [J] / [ESC] keys
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' || e.key === 'j' || e.key === 'J') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const currentCategory = LORE_CATEGORIES[activeTab] || LORE_CATEGORIES.characters;
  const allEntries = currentCategory.entries;

  const filteredEntries = allEntries.filter((entry) => {
    if (!searchQuery.trim()) return true;
    const query = searchQuery.toLowerCase();
    return (
      entry.title.toLowerCase().includes(query) ||
      entry.epoch.toLowerCase().includes(query) ||
      entry.excerpt.toLowerCase().includes(query)
    );
  });

  const totalClues = Object.values(LORE_CATEGORIES).reduce(
    (acc, cat) => acc + cat.entries.length,
    0
  );
  const totalUnlocked = Object.values(LORE_CATEGORIES).reduce(
    (acc, cat) =>
      acc +
      cat.entries.filter(
        (e) => e.unlockedByDefault || unlockedIds.includes(e.id)
      ).length,
    0
  );

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100vw',
        height: '100vh',
        backgroundColor: 'rgba(5, 7, 16, 0.92)',
        backdropFilter: 'blur(16px)',
        zIndex: 700,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1.5rem',
        animation: 'fadeIn 0.25s ease'
      }}
    >
      <div
        className="glass-panel-heavy cyber-border"
        style={{
          width: 'min(94vw, 1020px)',
          height: 'min(90vh, 740px)',
          display: 'flex',
          flexDirection: 'column',
          background: 'rgba(10, 13, 26, 0.96)',
          borderColor: currentCategory.color,
          borderRadius: 'var(--radius-md)',
          boxShadow: `0 0 40px rgba(0, 0, 0, 0.8), 0 0 20px ${currentCategory.color}22`,
          overflow: 'hidden'
        }}
      >
        {/* Header Bar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '1.25rem 1.75rem',
            borderBottom: '1px solid var(--border-subtle)',
            background: 'rgba(255, 255, 255, 0.02)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
            <Logo size="sm" glow={false} showTagline={false} />
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#FFFFFF', letterSpacing: '0.04em' }}>
                  CHRONO CODEX & STORY JOURNAL
                </h2>
                <Badge variant="gold" size="sm">
                  {totalUnlocked} / {totalClues} Discovered
                </Badge>
              </div>
              <p style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)', marginTop: '2px' }}>
                Chronicles of the Continuum, Artifacts of Power, and the History of Aervyn [J]
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              AudioSystem.playInteract?.();
              onClose();
            }}
            style={{
              background: 'rgba(255, 255, 255, 0.06)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-sm)',
              color: 'var(--color-text-secondary)',
              cursor: 'pointer',
              padding: '0.45rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'all 0.2s ease'
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Categories Tab Navigation */}
        <div
          style={{
            display: 'flex',
            gap: '0.4rem',
            padding: '0.65rem 1.75rem',
            background: 'rgba(0, 0, 0, 0.3)',
            borderBottom: '1px solid var(--border-subtle)',
            overflowX: 'auto'
          }}
        >
          {Object.entries(LORE_CATEGORIES).map(([tabKey, category]) => {
            const Icon = CATEGORY_ICONS[tabKey] || BookOpen;
            const isActive = activeTab === tabKey;
            const catUnlocked = category.entries.filter(
              (e) => e.unlockedByDefault || unlockedIds.includes(e.id)
            ).length;

            return (
              <button
                key={tabKey}
                onClick={() => {
                  AudioSystem.playInteract?.();
                  setActiveTab(tabKey);
                  setSelectedEntry(null);
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  padding: '0.5rem 0.9rem',
                  borderRadius: 'var(--radius-sm)',
                  border: isActive ? `1px solid ${category.color}` : '1px solid transparent',
                  background: isActive ? `${category.color}18` : 'transparent',
                  color: isActive ? '#FFFFFF' : 'var(--color-text-secondary)',
                  cursor: 'pointer',
                  fontSize: '0.78rem',
                  fontWeight: isActive ? 700 : 500,
                  whiteSpace: 'nowrap',
                  transition: 'all 0.2s ease'
                }}
              >
                <Icon size={14} color={isActive ? category.color : 'currentColor'} />
                <span>{category.name}</span>
                <span
                  style={{
                    fontSize: '0.68rem',
                    color: isActive ? category.color : 'var(--color-text-muted)',
                    marginLeft: '2px'
                  }}
                >
                  ({catUnlocked}/{category.entries.length})
                </span>
              </button>
            );
          })}
        </div>

        {/* Content Body: Left Column Entry List, Right Column Detail View */}
        <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
          {/* Left Column: Entries List */}
          <div
            style={{
              width: '380px',
              borderRight: '1px solid var(--border-subtle)',
              display: 'flex',
              flexDirection: 'column',
              background: 'rgba(0, 0, 0, 0.15)'
            }}
          >
            {/* Search Input */}
            <div style={{ padding: '0.85rem 1rem', borderBottom: '1px solid var(--border-subtle)' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  background: 'rgba(255, 255, 255, 0.04)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--radius-sm)',
                  padding: '0.45rem 0.75rem'
                }}
              >
                <Search size={14} color="var(--color-text-muted)" />
                <input
                  type="text"
                  placeholder="Search entries..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: '#FFFFFF',
                    fontSize: '0.8rem',
                    width: '100%',
                    outline: 'none'
                  }}
                />
              </div>
            </div>

            {/* Entry Cards List */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '0.75rem' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                {filteredEntries.map((entry) => {
                  const isUnlocked = entry.unlockedByDefault || unlockedIds.includes(entry.id);
                  const isSelected = selectedEntry?.id === entry.id;

                  return (
                    <div
                      key={entry.id}
                      onClick={() => {
                        AudioSystem.playInteract?.();
                        setSelectedEntry(entry);
                      }}
                      style={{
                        padding: '0.75rem 0.9rem',
                        borderRadius: 'var(--radius-sm)',
                        background: isSelected
                          ? 'rgba(255, 255, 255, 0.08)'
                          : 'rgba(255, 255, 255, 0.02)',
                        border: isSelected
                          ? `1px solid ${currentCategory.color}`
                          : '1px solid rgba(255, 255, 255, 0.05)',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.2rem' }}>
                        <span
                          style={{
                            fontSize: '0.84rem',
                            fontWeight: 700,
                            color: isUnlocked ? '#FFFFFF' : 'var(--color-text-muted)'
                          }}
                        >
                          {isUnlocked ? entry.title : 'Encrypted Timeline Record'}
                        </span>
                        {isUnlocked ? (
                          <CheckCircle2 size={13} color="var(--color-success)" />
                        ) : (
                          <Lock size={13} color="var(--color-text-muted)" />
                        )}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.7rem' }}>
                        <span style={{ color: currentCategory.color, fontWeight: 600 }}>{entry.epoch}</span>
                        <span style={{ color: 'var(--color-text-muted)' }}>•</span>
                        <span style={{ color: 'var(--color-text-muted)' }}>
                          {isUnlocked ? 'Unlocked' : 'Locked'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Column: Detail View */}
          <div style={{ flex: 1, padding: '2rem', overflowY: 'auto' }}>
            {selectedEntry ? (
              (() => {
                const isUnlocked = selectedEntry.unlockedByDefault || unlockedIds.includes(selectedEntry.id);
                return (
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '0.65rem' }}>
                      <span
                        style={{
                          fontSize: '0.75rem',
                          color: currentCategory.color,
                          fontWeight: 700,
                          textTransform: 'uppercase',
                          letterSpacing: '0.1em'
                        }}
                      >
                        {selectedEntry.epoch}
                      </span>
                      <span style={{ color: 'var(--color-text-muted)' }}>//</span>
                      <span style={{ fontSize: '0.75rem', color: isUnlocked ? 'var(--color-success)' : 'var(--color-text-muted)' }}>
                        {isUnlocked ? 'ARCHIVE DECRYPTED' : 'RECORD RESTRICTED'}
                      </span>
                    </div>

                    <h1 style={{ fontSize: '1.65rem', fontWeight: 800, color: '#FFFFFF', marginBottom: '1rem', letterSpacing: '0.02em' }}>
                      {isUnlocked ? selectedEntry.title : 'Classified Continuum Event'}
                    </h1>

                    {isUnlocked ? (
                      <>
                        <div
                          style={{
                            padding: '1rem 1.25rem',
                            borderRadius: 'var(--radius-sm)',
                            background: 'rgba(255, 255, 255, 0.03)',
                            borderLeft: `3px solid ${currentCategory.color}`,
                            fontStyle: 'italic',
                            color: '#E2E8F0',
                            fontSize: '0.92rem',
                            lineHeight: 1.6,
                            marginBottom: '1.5rem'
                          }}
                        >
                          "{selectedEntry.excerpt}"
                        </div>

                        <div style={{ color: 'var(--color-text-secondary)', fontSize: '0.95rem', lineHeight: 1.8 }}>
                          {selectedEntry.details}
                        </div>
                      </>
                    ) : (
                      <div
                        style={{
                          padding: '2.5rem',
                          textAlign: 'center',
                          borderRadius: 'var(--radius-sm)',
                          border: '1px dashed var(--border-subtle)',
                          background: 'rgba(0, 0, 0, 0.2)'
                        }}
                      >
                        <Lock size={36} color="var(--color-text-muted)" style={{ margin: '0 auto 1rem auto' }} />
                        <h3 style={{ fontSize: '1rem', color: '#FFFFFF', marginBottom: '0.5rem' }}>
                          Timeline Record Encrypted
                        </h3>
                        <p style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)', maxWidth: '420px', margin: '0 auto' }}>
                          Explore the corresponding timeline world, complete missions, or commune with NPCs to unlock this historical entry.
                        </p>
                      </div>
                    )}
                  </div>
                );
              })()
            ) : (
              <div
                style={{
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--color-text-muted)',
                  textAlign: 'center'
                }}
              >
                <BookOpen size={42} style={{ opacity: 0.3, marginBottom: '1rem' }} />
                <p style={{ fontSize: '0.9rem' }}>Select an archive record from the left to inspect historical details.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
