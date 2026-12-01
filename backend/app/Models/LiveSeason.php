<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class LiveSeason extends Model
{
    protected $fillable = [
        'name',
        'slug',
        'description',
        'banner_url',
        'starts_at',
        'ends_at',
        'status',
        'max_level',
        'xp_per_level',
        'featured_achievements',
        'is_immutable',
    ];

    protected $casts = [
        'starts_at' => 'datetime',
        'ends_at' => 'datetime',
        'max_level' => 'integer',
        'xp_per_level' => 'integer',
        'featured_achievements' => 'array',
        'is_immutable' => 'boolean',
    ];

    public function levels(): HasMany
    {
        return $this->hasMany(LiveSeasonLevel::class, 'season_id')->orderBy('level');
    }

    public function isAuthoritativelyActive(): bool
    {
        if ($this->status !== 'active') {
            return false;
        }
        $nowUtc = now('UTC');
        if ($this->starts_at && $this->starts_at->copy()->utc()->gt($nowUtc)) {
            return false;
        }
        if ($this->ends_at && $this->ends_at->copy()->utc()->lt($nowUtc)) {
            return false;
        }
        return true;
    }
}
