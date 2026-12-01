<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class EventReward extends Model
{
    protected $fillable = [
        'event_id',
        'reward_code',
        'name',
        'description',
        'reward_type',
        'xp_amount',
        'token_amount',
        'token_cost',
        'payload',
        'is_active',
    ];

    protected $casts = [
        'xp_amount' => 'integer',
        'token_amount' => 'integer',
        'token_cost' => 'integer',
        'payload' => 'array',
        'is_active' => 'boolean',
    ];

    public function event(): BelongsTo
    {
        return $this->belongsTo(LiveEvent::class, 'event_id');
    }
}
