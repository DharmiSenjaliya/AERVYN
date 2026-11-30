<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PlayerSecret extends Model
{
    use HasFactory;

    protected $table = 'player_secrets';

    protected $fillable = [
        'user_id',
        'save_slot',
        'secret_id',
        'world_id',
        'discovered_at',
    ];

    protected function casts(): array
    {
        return [
            'save_slot' => 'integer',
            'discovered_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function secret(): BelongsTo
    {
        return $this->belongsTo(Secret::class, 'secret_id', 'id');
    }
}
