<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PlayerExpansionState extends Model
{
    protected $fillable = [
        'user_id',
        'save_slot',
        'module_id',
        'world_id',
        'schema_version',
        'is_preview_state',
        'mission_states',
        'story_flags',
        'puzzle_states',
        'discovered_collectibles',
        'unlocked_achievements',
        'boss_attempts',
        'expansion_xp',
    ];

    protected function casts(): array
    {
        return [
            'save_slot' => 'integer',
            'is_preview_state' => 'boolean',
            'mission_states' => 'array',
            'story_flags' => 'array',
            'puzzle_states' => 'array',
            'discovered_collectibles' => 'array',
            'unlocked_achievements' => 'array',
            'boss_attempts' => 'array',
            'expansion_xp' => 'integer',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function module(): BelongsTo
    {
        return $this->belongsTo(ContentModule::class, 'module_id');
    }

    public function world(): BelongsTo
    {
        return $this->belongsTo(ExpansionWorld::class, 'world_id');
    }
}
