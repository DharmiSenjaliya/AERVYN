<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PlayerCollectible extends Model
{
    use HasFactory;

    protected $table = 'player_collectibles';

    protected $fillable = [
        'user_id',
        'save_slot',
        'collectible_id',
        'world_id',
        'category',
        'collected_at',
    ];

    protected function casts(): array
    {
        return [
            'save_slot' => 'integer',
            'collected_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function collectible(): BelongsTo
    {
        return $this->belongsTo(Collectible::class, 'collectible_id', 'id');
    }
}
