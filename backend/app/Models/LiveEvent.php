<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class LiveEvent extends Model
{
    protected $fillable = [
        'name',
        'slug',
        'description',
        'type',
        'status',
        'visibility',
        'priority',
        'starts_at',
        'ends_at',
        'reset_period',
        'replay_policy',
        'daily_xp_cap',
        'weekly_xp_cap',
        'event_xp_cap',
        'min_player_level',
        'required_world_id',
        'theme_color',
        'banner_url',
        'icon',
        'rules',
        'modifiers',
        'community_target',
        'community_progress',
        'created_by',
        'updated_by',
    ];

    protected $casts = [
        'starts_at' => 'datetime',
        'ends_at' => 'datetime',
        'priority' => 'integer',
        'daily_xp_cap' => 'integer',
        'weekly_xp_cap' => 'integer',
        'event_xp_cap' => 'integer',
        'min_player_level' => 'integer',
        'rules' => 'array',
        'modifiers' => 'array',
        'community_target' => 'integer',
        'community_progress' => 'integer',
    ];

    public function challenges(): HasMany
    {
        return $this->hasMany(LiveEventChallenge::class, 'event_id')->orderBy('display_order');
    }

    public function rewards(): HasMany
    {
        return $this->hasMany(EventReward::class, 'event_id');
    }

    public function participants(): HasMany
    {
        return $this->hasMany(EventParticipant::class, 'event_id');
    }

    public function isAuthoritativelyActive(): bool
    {
        if ($this->status !== 'active') {
            return false;
        }
        $nowUtc = now('UTC');
        if ($this->starts_at && $this->starts_at->copy()->utc()->gt($nowUtc)) {
            return false;
        }
        if ($this->ends_at && $this->ends_at->copy()->utc()->lt($nowUtc)) {
            return false;
        }
        return true;
    }

    public function resolveCurrentPeriodKey(): string
    {
        $nowUtc = now('UTC');
        return match ($this->reset_period) {
            'daily' => $nowUtc->format('Y-m-d'),
            'weekly' => $nowUtc->format('o-\\WW'),
            default => 'global',
        };
    }
}
