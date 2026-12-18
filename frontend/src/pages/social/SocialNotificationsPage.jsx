import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import {
  Bell,
  CheckCheck,
  UserPlus,
  Swords,
  Trophy,
  UserX,
  Clock,
  ExternalLink
} from 'lucide-react';

export default function SocialNotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [actionLoading, setActionLoading] = useState(false);

  const fetchNotifications = useCallback(async () => {
    try {
      const res = await api.get('/social/notifications');
      if (res.data?.success) {
        setNotifications(res.data.data?.notifications || []);
        setUnreadCount(res.data.data?.unread_count || 0);
      }
    } catch {
      // Keep previous list on transient failure
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await api.get('/social/notifications');
        if (active && res.data?.success) {
          setNotifications(res.data.data?.notifications || []);
          setUnreadCount(res.data.data?.unread_count || 0);
        }
      } catch {
        // Ignore transient network failure
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  const handleMarkAsRead = async (id) => {
    try {
      await api.post(`/social/notifications/${id}/read`);
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read_at: new Date().toISOString() } : n)));
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch {
      // Ignore error
    }
  };

  const handleMarkAllRead = async () => {
    try {
      setActionLoading(true);
      await api.post('/social/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, read_at: n.read_at || new Date().toISOString() })));
      setUnreadCount(0);
    } catch {
      await fetchNotifications();
    } finally {
      setActionLoading(false);
    }
  };

  const getNotificationIcon = (type) => {
    if (type?.includes('friend')) {
      if (type.includes('removed')) return <UserX size={18} color="#EF4444" />;
      return <UserPlus size={18} color="#00D9FF" />;
    }
    if (type?.includes('challenge')) {
      if (type.includes('completed')) return <Trophy size={18} color="#F5B942" />;
      return <Swords size={18} color="#A78BFA" />;
    }
    return <Bell size={18} color="#60A5FA" />;
  };

  const getActionLink = (type) => {
    if (type?.includes('friend_request')) return { path: '/social/requests', label: 'View Requests' };
    if (type?.includes('friend')) return { path: '/social/friends', label: 'Friends Roster' };
    if (type?.includes('challenge')) return { path: '/social/challenges', label: 'Open Challenges' };
    return null;
  };

  const filteredNotifications = notifications.filter((item) => {
    if (filter === 'unread') return !item.read_at;
    if (filter === 'read') return !!item.read_at;
    return true;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Header & Controls */}
      <Card style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
            <h1 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#FFFFFF', margin: 0 }}>Social Notifications</h1>
            {unreadCount > 0 && <Badge variant="cyan" size="sm">{unreadCount} Unread</Badge>}
          </div>
          <p style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)', margin: '0.25rem 0 0 0' }}>
            Friend requests, challenge invites, and milestone updates from players.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', gap: '0.25rem', padding: '0.25rem', borderRadius: 'var(--radius-sm)', background: '#080B18', border: '1px solid var(--border-subtle)' }}>
            {['all', 'unread', 'read'].map((key) => {
              const selected = filter === key;
              return (
                <button
                  key={key}
                  onClick={() => setFilter(key)}
                  style={{
                    padding: '0.35rem 0.7rem',
                    borderRadius: '6px',
                    fontSize: '0.76rem',
                    fontWeight: selected ? 700 : 500,
                    textTransform: 'capitalize',
                    background: selected ? '#00D9FF' : 'transparent',
                    color: selected ? '#080B18' : 'var(--color-text-muted)',
                    border: 'none',
                    cursor: 'pointer'
                  }}
                >
                  {key}
                </button>
              );
            })}
          </div>

          {unreadCount > 0 && (
            <Button variant="secondary" size="sm" icon={CheckCheck} onClick={handleMarkAllRead} disabled={actionLoading}>
              Mark All Read
            </Button>
          )}
        </div>
      </Card>

      {/* Notifications List */}
      {loading ? (
        <Card style={{ padding: '2.5rem', textAlign: 'center', color: 'var(--color-text-muted)', fontSize: '0.84rem' }}>
          Loading notifications...
        </Card>
      ) : filteredNotifications.length === 0 ? (
        <Card style={{ padding: '2.5rem', textAlign: 'center' }}>
          <Bell size={34} color="var(--color-text-dim)" style={{ marginBottom: '0.6rem' }} />
          <h3 style={{ fontSize: '0.98rem', color: 'var(--color-text-secondary)', margin: '0 0 0.25rem 0' }}>No Notifications</h3>
          <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', margin: 0 }}>
            {filter === 'unread' ? 'All notifications have been read.' : 'No social activity yet.'}
          </p>
        </Card>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {filteredNotifications.map((item) => {
            const isRead = !!item.read_at;
            const action = getActionLink(item.type);

            return (
              <Card
                key={item.id}
                style={{
                  borderColor: isRead ? 'var(--border-subtle)' : 'var(--border-cyan)',
                  background: isRead ? 'rgba(16, 22, 42, 0.55)' : 'rgba(12, 24, 48, 0.85)'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.9rem' }}>
                  <div style={{ padding: '0.6rem', borderRadius: 'var(--radius-sm)', background: isRead ? 'rgba(8, 11, 24, 0.6)' : 'rgba(0, 217, 255, 0.1)', border: `1px solid ${isRead ? 'var(--border-subtle)' : 'var(--border-cyan)'}` }}>
                    {getNotificationIcon(item.type)}
                  </div>

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap', marginBottom: '0.25rem' }}>
                      <h4 style={{ margin: 0, fontSize: '0.9rem', fontWeight: 700, color: isRead ? 'var(--color-text-secondary)' : '#FFFFFF' }}>
                        {item.title}
                      </h4>
                      <span style={{ fontSize: '0.72rem', color: 'var(--color-text-dim)', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                        <Clock size={12} />
                        {item.created_at ? new Date(item.created_at).toLocaleString() : '—'}
                      </span>
                    </div>

                    <p style={{ margin: '0 0 0.7rem 0', fontSize: '0.82rem', color: 'var(--color-text-muted)', lineHeight: 1.5 }}>
                      {item.message}
                    </p>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                      {action && (
                        <Link
                          to={action.path}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.35rem',
                            padding: '0.35rem 0.7rem',
                            borderRadius: 'var(--radius-sm)',
                            background: 'rgba(0, 217, 255, 0.12)',
                            border: '1px solid var(--border-cyan)',
                            color: '#00D9FF',
                            fontSize: '0.76rem',
                            fontWeight: 600,
                            textDecoration: 'none'
                          }}
                        >
                          <span>{action.label}</span>
                          <ExternalLink size={12} />
                        </Link>
                      )}

                      {!isRead && (
                        <Button variant="ghost" size="xs" icon={CheckCheck} onClick={() => handleMarkAsRead(item.id)}>
                          Mark Read
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
