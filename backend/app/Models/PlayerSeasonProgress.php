<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PlayerSeasonProgress extends Model
{
    protected $table = 'player_season_progress';

    protected $fillable = [
        'season_id',
        'user_id',
        'event_xp',
        'current_level',
        'claimed_levels',
        'last_xp_at',
    ];

    protected $casts = [
        'event_xp' => 'integer',
        'current_level' => 'integer',
        'claimed_levels' => 'array',
        'last_xp_at' => 'datetime',
    ];

    public function season(): BelongsTo
    {
        return $this->belongsTo(LiveSeason::class, 'season_id');
    }
}
