<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PlayerEventReward extends Model
{
    protected $fillable = [
        'user_id',
        'event_id',
        'reward_id',
        'source',
        'claimed_at',
    ];

    protected $casts = [
        'claimed_at' => 'datetime',
    ];

    public function reward(): BelongsTo
    {
        return $this->belongsTo(EventReward::class, 'reward_id');
    }

    public function event(): BelongsTo
    {
        return $this->belongsTo(LiveEvent::class, 'event_id');
    }
}
