<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class SideMission extends Model
{
    use HasFactory;

    protected $keyType = 'string';
    public $incrementing = false;

    protected $fillable = [
        'id',
        'world_id',
        'title',
        'description',
        'type',
        'npc_source',
        'objectives',
        'prerequisites',
        'story_flags',
        'xp_reward',
        'rewards',
        'is_replayable',
        'is_active',
        'sort_order',
    ];

    protected function casts(): array
    {
        return [
            'objectives' => 'array',
            'prerequisites' => 'array',
            'story_flags' => 'array',
            'rewards' => 'array',
            'xp_reward' => 'integer',
            'is_replayable' => 'boolean',
            'is_active' => 'boolean',
            'sort_order' => 'integer',
        ];
    }

    public function world(): BelongsTo
    {
        return $this->belongsTo(World::class, 'world_id', 'id');
    }

    public function playerProgress(): HasMany
    {
        return $this->hasMany(PlayerSideMission::class, 'side_mission_id', 'id');
    }
}
