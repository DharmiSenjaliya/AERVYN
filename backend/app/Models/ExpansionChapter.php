<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ExpansionChapter extends Model
{
    protected $fillable = [
        'chapter_key',
        'module_id',
        'world_id',
        'chapter_number',
        'title',
        'synopsis',
        'required_flags',
        'completion_flags',
        'status',
        'localization_keys',
        'metadata',
    ];

    protected function casts(): array
    {
        return [
            'chapter_number' => 'integer',
            'required_flags' => 'array',
            'completion_flags' => 'array',
            'localization_keys' => 'array',
            'metadata' => 'array',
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

    public function missions(): HasMany
    {
        return $this->hasMany(ExpansionMission::class, 'chapter_id')->orderBy('sort_order');
    }
}
