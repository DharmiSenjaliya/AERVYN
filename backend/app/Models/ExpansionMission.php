<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ExpansionMission extends Model
{
    public const MISSION_TYPES = ['main', 'side', 'optional'];

    public const OBJECTIVE_TYPES = [
        'reach_location',
        'interact',
        'collect',
        'defeat',
        'escort',
        'investigate',
        'solve_puzzle',
        'activate',
        'survive',
        'protect',
        'deliver',
        'discover',
        'trigger_event',
    ];

    public const STATES = [
        'locked',
        'available',
        'active',
        'objective_in_progress',
        'objective_complete',
        'mission_complete',
        'failed',
        'abandoned',
        'replayable',
    ];

    protected $fillable = [
        'mission_key',
        'module_id',
        'world_id',
        'chapter_id',
        'mission_type',
        'title',
        'description',
        'objectives',
        'required_flags',
        'grant_flags_on_complete',
        'reward_payload',
        'xp_reward',
        'is_replayable',
        'status',
        'sort_order',
        'localization_keys',
    ];

    protected function casts(): array
    {
        return [
            'objectives' => 'array',
            'required_flags' => 'array',
            'grant_flags_on_complete' => 'array',
            'reward_payload' => 'array',
            'xp_reward' => 'integer',
            'is_replayable' => 'boolean',
            'sort_order' => 'integer',
            'localization_keys' => 'array',
        ];
    }

    public function module(): BelongsTo
    {
        return $this->belongsTo(ContentModule::class, 'module_id');
    }

    public function world(): BelongsTo
    {
        return $this->belongsTo(ExpansionWorld::class, 'world_id');
    }

    public function chapter(): BelongsTo
    {
        return $this->belongsTo(ExpansionChapter::class, 'chapter_id');
    }
}
