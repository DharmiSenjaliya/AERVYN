<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class NewGamePlusProfile extends Model
{
    use HasFactory;

    protected $table = 'new_game_plus_profiles';

    protected $fillable = [
        'user_id',
        'source_save_slot',
        'ng_plus_slot',
        'cycle',
        'unlocked_at',
        'carried_cosmetics',
        'carried_titles',
        'carried_achievements',
        'carried_collectibles',
        'difficulty_modifier',
        'status',
    ];

    protected function casts(): array
    {
        return [
            'source_save_slot' => 'integer',
            'ng_plus_slot' => 'integer',
            'cycle' => 'integer',
            'unlocked_at' => 'datetime',
            'carried_cosmetics' => 'array',
            'carried_titles' => 'array',
            'carried_achievements' => 'array',
            'carried_collectibles' => 'array',
            'difficulty_modifier' => 'float',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
