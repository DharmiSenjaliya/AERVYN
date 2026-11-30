<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Secret extends Model
{
    use HasFactory;

    protected $keyType = 'string';
    public $incrementing = false;

    protected $fillable = [
        'id',
        'world_id',
        'title',
        'description',
        'discovery_type',
        'hint',
        'coordinates',
        'xp_reward',
        'rewards',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'coordinates' => 'array',
            'rewards' => 'array',
            'xp_reward' => 'integer',
            'is_active' => 'boolean',
        ];
    }

    public function world(): BelongsTo
    {
        return $this->belongsTo(World::class, 'world_id', 'id');
    }

    public function discoveries(): HasMany
    {
        return $this->hasMany(PlayerSecret::class, 'secret_id', 'id');
    }
}
