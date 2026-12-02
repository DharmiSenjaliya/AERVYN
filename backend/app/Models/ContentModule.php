<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ContentModule extends Model
{
    public const STATUSES = [
        'draft',
        'in_development',
        'qa',
        'scheduled',
        'published',
        'unpublished',
        'archived',
    ];

    public const CONTENT_TYPES = [
        'story_expansion',
        'new_world',
        'new_chapter',
        'side_story',
        'side_mission_pack',
        'character_pack',
        'puzzle_pack',
        'challenge_pack',
        'seasonal_story',
        'special_event',
        'cosmetic_content',
        'free_content_update',
        'optional_dlc',
    ];

    public const ACCESS_MODELS = [
        'free',
        'included',
        'licensed',
        'optional_dlc',
        'temporarily_unavailable',
        'scheduled',
        'archived',
    ];

    protected $fillable = [
        'module_key',
        'title',
        'version',
        'description',
        'story_category',
        'content_type',
        'status',
        'access_model',
        'required_game_version',
        'prerequisites',
        'media_refs',
        'world_refs',
        'mission_refs',
        'character_refs',
        'reward_refs',
        'feature_flag_key',
        'announcement_enabled',
        'announcement_title',
        'announcement_body',
        'publish_at',
        'unpublish_at',
        'published_at',
        'localization_keys',
        'metadata',
        'created_by',
    ];

    protected function casts(): array
    {
        return [
            'prerequisites' => 'array',
            'media_refs' => 'array',
            'world_refs' => 'array',
            'mission_refs' => 'array',
            'character_refs' => 'array',
            'reward_refs' => 'array',
            'localization_keys' => 'array',
            'metadata' => 'array',
            'announcement_enabled' => 'boolean',
            'publish_at' => 'datetime',
            'unpublish_at' => 'datetime',
            'published_at' => 'datetime',
        ];
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function versions(): HasMany
    {
        return $this->hasMany(ContentModuleVersion::class, 'module_id')->orderByDesc('id');
    }

    public function worlds(): HasMany
    {
        return $this->hasMany(ExpansionWorld::class, 'module_id')->orderBy('display_order');
    }

    public function chapters(): HasMany
    {
        return $this->hasMany(ExpansionChapter::class, 'module_id')->orderBy('chapter_number');
    }

    public function missions(): HasMany
    {
        return $this->hasMany(ExpansionMission::class, 'module_id')->orderBy('sort_order');
    }

    public function entities(): HasMany
    {
        return $this->hasMany(ExpansionEntity::class, 'module_id')->orderBy('id');
    }

    public function entitlements(): HasMany
    {
        return $this->hasMany(PlayerContentEntitlement::class, 'module_id');
    }

    public function isPubliclyVisible(): bool
    {
        if ($this->status !== 'published') {
            return false;
        }
        $now = now();
        if ($this->publish_at && $now->lt($this->publish_at)) {
            return false;
        }
        if ($this->unpublish_at && $now->gte($this->unpublish_at)) {
            return false;
        }
        return true;
    }
}
