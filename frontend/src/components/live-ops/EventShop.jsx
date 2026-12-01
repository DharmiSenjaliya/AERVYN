import React from 'react';
import { Coins, CheckCircle2, ShoppingBag, ShieldCheck } from 'lucide-react';
import Card from '../common/Card';
import Badge from '../common/Badge';
import Button from '../common/Button';

export default function EventShop({
  shopItems = [],
  vaultRewards = [],
  chronoTokens = 0,
  busyId = null,
  onPurchaseShopItem,
  onRedeemVaultReward,
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <Card
        title="Seasonal Event Shop (Chrono Tokens)"
        subtitle="100% Deterministic Cosmetic & Achievement Rewards — Zero Loot Boxes, Zero RNG, Zero Pay-to-Win"
        headerRight={
          <Badge variant="gold" size="sm">
            <Coins size={12} style={{ marginRight: '0.25rem' }} />
            {chronoTokens} Chrono Tokens
          </Badge>
        }
      >
        {shopItems.length === 0 ? (
          <div style={{ color: 'var(--color-text-muted)', fontSize: '0.84rem' }}>
            No published Event Shop items currently available.
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: '0.85rem' }}>
            {shopItems.map((item) => {
              const affordable = chronoTokens >= item.token_cost;
              const soldOut = item.stock_remaining !== null && item.stock_remaining <= 0;
              return (
                <div
                  key={item.id}
                  style={{
                    padding: '1rem',
                    borderRadius: '10px',
                    background: 'rgba(255,255,255,0.03)',
                    border: item.owned ? '1px solid rgba(16,185,129,0.4)' : '1px solid var(--border-subtle)',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: '0.65rem',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap', marginBottom: '0.4rem' }}>
                      <Badge variant="purple" size="sm">{String(item.item_type || 'cosmetic').toUpperCase()}</Badge>
                      {item.stock_remaining !== null && (
                        <Badge variant="cyan" size="sm">Stock: {item.stock_remaining}</Badge>
                      )}
                    </div>
                    <h4 style={{ margin: '0 0 0.25rem 0', fontSize: '0.94rem', fontWeight: 700, color: '#FFFFFF' }}>{item.name}</h4>
                    <p style={{ margin: 0, fontSize: '0.76rem', color: 'var(--color-text-muted)', lineHeight: 1.45 }}>{item.description}</p>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', paddingTop: '0.4rem', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                    <span style={{ fontSize: '0.8rem', fontWeight: 800, color: '#F5B942' }}>
                      {item.token_cost} Tokens
                    </span>
                    {item.owned ? (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.75rem', color: '#10B981', fontWeight: 700 }}>
                        <CheckCircle2 size={14} /> Owned
                      </span>
                    ) : (
                      <Button
                        variant={affordable && !soldOut ? 'cyan' : 'secondary'}
                        size="xs"
                        icon={ShoppingBag}
                        disabled={!affordable || soldOut}
                        loading={busyId === `shop_${item.id}`}
                        onClick={() => onPurchaseShopItem?.(item.id)}
                      >
                        {soldOut ? 'Sold Out' : affordable ? 'Unlock' : 'Need Tokens'}
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {vaultRewards.length > 0 && (
        <Card
          title="Chrono Token Vault"
          subtitle="Direct Achievement & Profile Frame Exchange"
          headerRight={<ShieldCheck size={16} color="#00D9FF" />}
        >
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: '0.85rem' }}>
            {vaultRewards.map((r) => {
              const affordable = chronoTokens >= r.token_cost;
              return (
                <div
                  key={r.id}
                  style={{
                    padding: '0.95rem',
                    borderRadius: '10px',
                    background: 'rgba(255,255,255,0.025)',
                    border: '1px solid var(--border-subtle)',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: '0.6rem',
                  }}
                >
                  <div>
                    <Badge variant="gold" size="sm">{String(r.reward_type).toUpperCase()}</Badge>
                    <h4 style={{ margin: '0.35rem 0 0.2rem 0', fontSize: '0.92rem', color: '#FFFFFF' }}>{r.name}</h4>
                    <p style={{ margin: 0, fontSize: '0.76rem', color: 'var(--color-text-muted)' }}>{r.description}</p>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                    <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#00D9FF' }}>
                      {r.token_cost} Tokens {r.xp_amount > 0 ? `• +${r.xp_amount} XP` : ''}
                    </span>
                    {r.owned ? (
                      <span style={{ fontSize: '0.74rem', color: '#10B981', fontWeight: 700 }}>Unlocked</span>
                    ) : (
                      <Button
                        variant={affordable ? 'cyan' : 'secondary'}
                        size="xs"
                        disabled={!affordable}
                        loading={busyId === `r_${r.id}`}
                        onClick={() => onRedeemVaultReward?.(r.id)}
                      >
                        Redeem
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}
    </div>
  );
}
