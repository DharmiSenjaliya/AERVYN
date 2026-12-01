<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PlayerEventProgress extends Model
{
    protected $table = 'player_event_progress';

    protected $fillable = [
        'challenge_id',
        'event_id',
        'user_id',
        'period_key',
        'current_progress',
        'target_progress',
        'completed_at',
        'claimed_at',
    ];

    protected $casts = [
        'current_progress' => 'integer',
        'target_progress' => 'integer',
        'completed_at' => 'datetime',
        'claimed_at' => 'datetime',
    ];

    public function challenge(): BelongsTo
    {
        return $this->belongsTo(LiveEventChallenge::class, 'challenge_id');
    }

    public function event(): BelongsTo
    {
        return $this->belongsTo(LiveEvent::class, 'event_id');
    }
}
