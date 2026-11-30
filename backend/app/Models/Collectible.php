<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Collectible extends Model
{
    protected $keyType = 'string';
    public $incrementing = false;

    protected $fillable = [
        'id',
        'world_id',
        'category',
        'rarity',
        'name',
        'description',
        'story_text',
        'location_hint',
        'coordinates',
        'xp_reward',
        'journal_entry_id',
        'is_active',
    ];

    protected $casts = [
        'coordinates' => 'array',
        'xp_reward' => 'integer',
        'is_active' => 'boolean',
    ];

    public function world(): BelongsTo
    {
        return $this->belongsTo(World::class, 'world_id', 'id');
    }

    public function playerCollectibles(): HasMany
    {
        return $this->hasMany(PlayerCollectible::class, 'collectible_id', 'id');
    }
}
