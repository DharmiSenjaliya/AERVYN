<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class EventParticipant extends Model
{
    protected $fillable = [
        'event_id',
        'user_id',
        'event_points',
        'challenges_completed',
        'best_time_seconds',
        'joined_at',
        'last_activity_at',
    ];

    protected $casts = [
        'event_points' => 'integer',
        'challenges_completed' => 'integer',
        'best_time_seconds' => 'integer',
        'joined_at' => 'datetime',
        'last_activity_at' => 'datetime',
    ];

    public function event(): BelongsTo
    {
        return $this->belongsTo(LiveEvent::class, 'event_id');
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
