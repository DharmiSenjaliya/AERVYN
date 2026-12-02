<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ExpansionEntity extends Model
{
    public const ENTITY_TYPES = [
        'npc',
        'dialogue',
        'cutscene',
        'enemy',
        'boss',
        'puzzle',
        'collectible',
        'achievement',
        'reward',
        'localization_bundle',
    ];

    protected $fillable = [
        'module_id',
        'world_id',
        'entity_type',
        'entity_key',
        'title',
        'description',
        'config_payload',
        'voice_ready_refs',
        'localization_keys',
        'status',
        'created_by',
    ];

    protected function casts(): array
    {
        return [
            'config_payload' => 'array',
            'voice_ready_refs' => 'array',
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
}
