import React, { useState, useEffect, useCallback } from 'react';
import {
  CheckCircle,
  AlertTriangle,
  AlertCircle,
  Info,
  Trophy,
  Target,
  CloudCheck,
  BookOpen,
  X
} from 'lucide-react';
import AudioSystem from '../systems/AudioSystem';

/**
 * AERVYN: Echoes of Time - In-Game HUD Notification Toast System
 * Handles real-time system alerts, save status, mission progress,
 * story codex unlocks, and achievement notifications.
 */

// Global trigger helper
export const showGameNotification = (notification) => {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('aervyn:notify', { detail: notification }));
  }
};

export default function NotificationSystem() {
  const [notifications, setNotifications] = useState([]);

  const removeNotification = useCallback((id) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  }, []);

  const addNotification = useCallback((detail) => {
    if (!detail) return;

    const id = detail.id || `notif_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
    const type = (detail.type || 'info').toLowerCase();
    const title = detail.title || 'NOTIFICATION';
    const message = detail.message || '';
    const duration = detail.duration !== undefined ? detail.duration : 3500;

    // Trigger acoustic UI cue
    try {
      if (type === 'save' || type === 'checkpoint') {
        AudioSystem.playCheckpointSaved?.();
      } else if (type === 'achievement' || type === 'success') {
        AudioSystem.playUISuccess?.();
      } else if (type === 'error' || type === 'warning') {
        AudioSystem.playUIError?.();
      } else if (type === 'mission' || type === 'story') {
        AudioSystem.playAbilityReveal?.();
      } else {
        AudioSystem.playUIClick?.();
      }
    } catch {}

    const newNotif = { id, type, title, message, duration };

    setNotifications((prev) => [newNotif, ...prev.slice(0, 3)]); // Keep max 4 toasts

    if (duration > 0) {
      setTimeout(() => {
        removeNotification(id);
      }, duration);
    }
  }, [removeNotification]);

  useEffect(() => {
    const handleEvent = (e) => {
      if (e.detail) {
        addNotification(e.detail);
      }
    };

    window.addEventListener('aervyn:notify', handleEvent);
    return () => window.removeEventListener('aervyn:notify', handleEvent);
  }, [addNotification]);

  if (notifications.length === 0) return null;

  const getTypeConfig = (type) => {
    switch (type) {
      case 'success':
        return {
          icon: CheckCircle,
          color: '#10B981',
          bg: 'rgba(6, 78, 59, 0.9)',
          border: 'rgba(16, 185, 129, 0.6)',
          shadow: '0 0 16px rgba(16, 185, 129, 0.3)'
        };
      case 'save':
      case 'checkpoint':
        return {
          icon: CloudCheck,
          color: '#00D9FF',
          bg: 'rgba(10, 25, 47, 0.94)',
          border: 'rgba(0, 217, 255, 0.6)',
          shadow: '0 0 16px rgba(0, 217, 255, 0.3)'
        };
      case 'achievement':
        return {
          icon: Trophy,
          color: '#F5B942',
          bg: 'rgba(45, 27, 3, 0.94)',
          border: 'rgba(245, 185, 66, 0.7)',
          shadow: '0 0 20px rgba(245, 185, 66, 0.35)'
        };
      case 'mission':
        return {
          icon: Target,
          color: '#38BDF8',
          bg: 'rgba(12, 74, 110, 0.92)',
          border: 'rgba(56, 189, 248, 0.6)',
          shadow: '0 0 16px rgba(56, 189, 248, 0.3)'
        };
      case 'story':
        return {
          icon: BookOpen,
          color: '#C084FC',
          bg: 'rgba(59, 7, 100, 0.92)',
          border: 'rgba(192, 132, 252, 0.6)',
          shadow: '0 0 16px rgba(192, 132, 252, 0.3)'
        };
      case 'warning':
        return {
          icon: AlertTriangle,
          color: '#FBBF24',
          bg: 'rgba(69, 26, 3, 0.92)',
          border: 'rgba(251, 191, 36, 0.6)',
          shadow: '0 0 16px rgba(251, 191, 36, 0.3)'
        };
      case 'error':
        return {
          icon: AlertCircle,
          color: '#EF4444',
          bg: 'rgba(69, 10, 10, 0.94)',
          border: 'rgba(239, 68, 68, 0.6)',
          shadow: '0 0 18px rgba(239, 68, 68, 0.35)'
        };
      case 'info':
      default:
        return {
          icon: Info,
          color: '#00D9FF',
          bg: 'rgba(15, 23, 42, 0.92)',
          border: 'rgba(0, 217, 255, 0.4)',
          shadow: '0 0 12px rgba(0, 217, 255, 0.2)'
        };
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        top: '1.5rem',
        right: '1.5rem',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.65rem',
        zIndex: 9999,
        pointerEvents: 'none',
        maxWidth: '380px',
        width: 'calc(100vw - 3rem)'
      }}
    >
      {notifications.map((notif) => {
        const config = getTypeConfig(notif.type);
        const IconComponent = config.icon;

        return (
          <div
            key={notif.id}
            style={{
              pointerEvents: 'auto',
              display: 'flex',
              alignItems: 'flex-start',
              gap: '0.75rem',
              padding: '0.75rem 1rem',
              borderRadius: 'var(--radius-sm, 6px)',
              background: config.bg,
              border: `1px solid ${config.border}`,
              boxShadow: `${config.shadow}, 0 8px 24px rgba(0, 0, 0, 0.6)`,
              backdropFilter: 'blur(10px)',
              animation: 'slideInRight 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
              transition: 'all 0.25s ease'
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '28px',
                height: '28px',
                borderRadius: '50%',
                background: 'rgba(255, 255, 255, 0.08)',
                color: config.color,
                flexShrink: 0,
                marginTop: '1px'
              }}
            >
              <IconComponent size={16} />
            </div>

            <div style={{ flex: 1, minWidth: 0, textAlign: 'left' }}>
              <div
                style={{
                  fontSize: '0.76rem',
                  fontWeight: 700,
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  color: config.color,
                  marginBottom: notif.message ? '0.2rem' : '0'
                }}
              >
                {notif.title}
              </div>
              {notif.message && (
                <div
                  style={{
                    fontSize: '0.78rem',
                    color: '#E2E8F0',
                    lineHeight: 1.4,
                    wordBreak: 'break-word'
                  }}
                >
                  {notif.message}
                </div>
              )}
            </div>

            <button
              onClick={() => removeNotification(notif.id)}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'rgba(255, 255, 255, 0.4)',
                cursor: 'pointer',
                padding: '2px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'color 0.15s ease'
              }}
              onMouseEnter={(e) => (e.currentTarget.style.color = '#FFFFFF')}
              onMouseLeave={(e) => (e.currentTarget.style.color = 'rgba(255, 255, 255, 0.4)')}
            >
              <X size={14} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
