<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class LiveEventShopItem extends Model
{
    protected $fillable = [
        'event_id',
        'reward_id',
        'item_code',
        'name',
        'description',
        'category',
        'reward_type',
        'token_cost',
        'max_quantity',
        'purchased_count',
        'is_published',
        'is_active',
        'payload',
        'starts_at',
        'ends_at',
    ];

    protected $casts = [
        'token_cost' => 'integer',
        'max_quantity' => 'integer',
        'purchased_count' => 'integer',
        'is_published' => 'boolean',
        'is_active' => 'boolean',
        'payload' => 'array',
        'starts_at' => 'datetime',
        'ends_at' => 'datetime',
    ];

    public function event(): BelongsTo
    {
        return $this->belongsTo(LiveEvent::class, 'event_id');
    }
}
