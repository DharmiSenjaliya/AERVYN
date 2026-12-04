<?php

namespace App\Models;

use App\Services\PrivacyRedactionService;
use Illuminate\Database\Eloquent\Model;

class PrivacyAuditLog extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'actor_user_id',
        'actor_role',
        'target_user_id',
        'action',
        'entity_type',
        'entity_id',
        'metadata',
        'created_at',
    ];

    protected function casts(): array
    {
        return [
            'metadata' => 'array',
            'created_at' => 'datetime',
        ];
    }

    public static function record(
        string $action,
        ?int $targetUserId = null,
        ?string $entityType = null,
        ?string $entityId = null,
        array $metadata = [],
        ?User $actor = null
    ): self {
        $resolvedActor = $actor ?? auth()->user();

        return self::create([
            'actor_user_id' => $resolvedActor?->id,
            'actor_role' => $resolvedActor?->role ?? 'system',
            'target_user_id' => $targetUserId,
            'action' => $action,
            'entity_type' => $entityType,
            'entity_id' => $entityId,
            'metadata' => PrivacyRedactionService::redactArray($metadata),
            'created_at' => now('UTC'),
        ]);
    }
}
