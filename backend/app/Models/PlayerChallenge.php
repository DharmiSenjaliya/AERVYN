<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PlayerChallenge extends Model
{
    use HasFactory;

    protected $table = 'player_challenges';

    protected $fillable = [
        'user_id',
        'save_slot',
        'challenge_id',
        'best_score',
        'completed',
        'completed_at',
        'attempts_count',
    ];

    protected function casts(): array
    {
        return [
            'save_slot' => 'integer',
            'best_score' => 'integer',
            'completed' => 'boolean',
            'completed_at' => 'datetime',
            'attempts_count' => 'integer',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function challenge(): BelongsTo
    {
        return $this->belongsTo(ChallengeDefinition::class, 'challenge_id', 'id');
    }
}
