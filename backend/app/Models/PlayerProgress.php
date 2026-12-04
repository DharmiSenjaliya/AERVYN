<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class PlayerProgress extends Model
{
    use HasFactory;

    protected $table = 'player_progress';

    protected $fillable = [
        'user_id',
        'save_slot',
        'save_revision',
        'save_version',
        'world_id',
        'current_mission',
        'current_step',
        'completed_objectives',
        'inventory',
        'checkpoint_id',
        'last_valid_checkpoint',
        'checkpoint_position',
        'is_completed',
        'ending_selected',
        'campaign_completed',
        'is_ng_plus',
        'ng_plus_cycle',
        'replay_mode',
        'active_replay_mission',
        'side_missions_completed_count',
        'collectibles_count',
        'secrets_count',
        'story_journal',
        'unlocked_abilities',
        'combat_stats',
        'puzzle_states',
        'defeated_encounters',
        'active_chapter',
        'story_flags',
        'unlocked_lore',
        'dialogue_state',
        'character_relationships',
        'playtime_seconds',
    ];

    protected function casts(): array
    {
        return [
            'save_slot' => 'integer',
            'save_revision' => 'integer',
            'save_version' => 'integer',
            'completed_objectives' => 'array',
            'inventory' => 'array',
            'story_journal' => 'array',
            'unlocked_abilities' => 'array',
            'combat_stats' => 'array',
            'puzzle_states' => 'array',
            'defeated_encounters' => 'array',
            'story_flags' => 'array',
            'unlocked_lore' => 'array',
            'dialogue_state' => 'array',
            'character_relationships' => 'array',
            'checkpoint_position' => 'array',
            'is_completed' => 'boolean',
            'campaign_completed' => 'boolean',
            'is_ng_plus' => 'boolean',
            'ng_plus_cycle' => 'integer',
            'replay_mode' => 'boolean',
            'side_missions_completed_count' => 'integer',
            'collectibles_count' => 'integer',
            'secrets_count' => 'integer',
            'current_step' => 'integer',
            'playtime_seconds' => 'integer',
        ];
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
