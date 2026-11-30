<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PlayerSideMission extends Model
{
    use HasFactory;

    protected $table = 'player_side_missions';

    protected $fillable = [
        'user_id',
        'save_slot',
        'side_mission_id',
        'status',
        'current_objective_index',
        'objective_progress',
        'times_completed',
        'first_completed_at',
        'last_completed_at',
    ];

    protected function casts(): array
    {
        return [
            'save_slot' => 'integer',
            'current_objective_index' => 'integer',
            'objective_progress' => 'array',
            'times_completed' => 'integer',
            'first_completed_at' => 'datetime',
            'last_completed_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function sideMission(): BelongsTo
    {
        return $this->belongsTo(SideMission::class, 'side_mission_id', 'id');
    }
}
