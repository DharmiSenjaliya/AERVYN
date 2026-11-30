<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ChallengeDefinition extends Model
{
    use HasFactory;

    protected $table = 'challenge_definitions';
    protected $keyType = 'string';
    public $incrementing = false;

    protected $fillable = [
        'id',
        'world_id',
        'challenge_type',
        'title',
        'description',
        'target_metric',
        'xp_reward',
        'rewards',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'target_metric' => 'integer',
            'xp_reward' => 'integer',
            'rewards' => 'array',
            'is_active' => 'boolean',
        ];
    }

    public function world(): BelongsTo
    {
        return $this->belongsTo(World::class, 'world_id', 'id');
    }

    public function playerAttempts(): HasMany
    {
        return $this->hasMany(PlayerChallenge::class, 'challenge_id', 'id');
    }
}
