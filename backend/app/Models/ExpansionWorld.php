<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ExpansionWorld extends Model
{
    protected $fillable = [
        'world_key',
        'module_id',
        'name',
        'description',
        'timeline_label',
        'environment_type',
        'lighting_profile',
        'weather_profile',
        'music_profile',
        'ambient_audio_profile',
        'unlock_requirements',
        'completion_requirements',
        'story_flag_prefix',
        'status',
        'display_order',
        'metadata',
    ];

    protected function casts(): array
    {
        return [
            'lighting_profile' => 'array',
            'weather_profile' => 'array',
            'music_profile' => 'array',
            'ambient_audio_profile' => 'array',
            'unlock_requirements' => 'array',
            'completion_requirements' => 'array',
            'metadata' => 'array',
            'display_order' => 'integer',
        ];
    }

    public function module(): BelongsTo
    {
        return $this->belongsTo(ContentModule::class, 'module_id');
    }

    public function chapters(): HasMany
    {
        return $this->hasMany(ExpansionChapter::class, 'world_id')->orderBy('chapter_number');
    }

    public function missions(): HasMany
    {
        return $this->hasMany(ExpansionMission::class, 'world_id')->orderBy('sort_order');
    }

    public function entities(): HasMany
    {
        return $this->hasMany(ExpansionEntity::class, 'world_id');
    }
}
