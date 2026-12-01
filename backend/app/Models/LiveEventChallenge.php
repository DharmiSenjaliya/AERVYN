<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class LiveEventChallenge extends Model
{
    protected $fillable = [
        'event_id',
        'title',
        'description',
        'category',
        'objective_type',
        'difficulty',
        'replay_policy',
        'cooldown_minutes',
        'max_completions',
        'target_count',
        'time_limit_seconds',
        'points_reward',
        'xp_reward',
        'challenge_xp_cap',
        'token_reward',
        'display_order',
        'is_active',
    ];

    protected $casts = [
        'target_count' => 'integer',
        'cooldown_minutes' => 'integer',
        'max_completions' => 'integer',
        'time_limit_seconds' => 'integer',
        'points_reward' => 'integer',
        'xp_reward' => 'integer',
        'challenge_xp_cap' => 'integer',
        'token_reward' => 'integer',
        'display_order' => 'integer',
        'is_active' => 'boolean',
    ];

    public function event(): BelongsTo
    {
        return $this->belongsTo(LiveEvent::class, 'event_id');
    }
}
