<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class GameSession extends Model
{
    use HasFactory;

    protected $table = 'game_sessions';

    protected $fillable = [
        'user_id',
        'session_token',
        'world_id',
        'save_slot',
        'current_checkpoint',
        'started_at',
        'ended_at',
        'last_active_at',
        'duration_seconds',
        'xp_earned',
        'completed',
        'device_info',
    ];

    protected function casts(): array
    {
        return [
            'save_slot' => 'integer',
            'started_at' => 'datetime',
            'ended_at' => 'datetime',
            'last_active_at' => 'datetime',
            'duration_seconds' => 'integer',
            'xp_earned' => 'integer',
            'completed' => 'boolean',
            'device_info' => 'array',
        ];
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
