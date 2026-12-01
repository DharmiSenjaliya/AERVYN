<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class LiveSeasonLevel extends Model
{
    protected $fillable = [
        'season_id',
        'level',
        'xp_required',
        'reward_id',
        'reward_name',
        'reward_type',
        'token_amount',
        'xp_bonus',
        'payload',
    ];

    protected $casts = [
        'level' => 'integer',
        'xp_required' => 'integer',
        'token_amount' => 'integer',
        'xp_bonus' => 'integer',
        'payload' => 'array',
    ];

    public function season(): BelongsTo
    {
        return $this->belongsTo(LiveSeason::class, 'season_id');
    }
}
