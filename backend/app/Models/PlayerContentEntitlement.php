<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PlayerContentEntitlement extends Model
{
    public const TYPES = ['free', 'included', 'licensed', 'optional_dlc', 'admin_grant', 'promo'];
    public const STATUSES = ['active', 'revoked', 'expired'];

    protected $fillable = [
        'user_id',
        'module_id',
        'entitlement_type',
        'source',
        'status',
        'granted_at',
        'expires_at',
        'granted_by',
        'metadata',
    ];

    protected function casts(): array
    {
        return [
            'granted_at' => 'datetime',
            'expires_at' => 'datetime',
            'metadata' => 'array',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function module(): BelongsTo
    {
        return $this->belongsTo(ContentModule::class, 'module_id');
    }

    public function isActive(): bool
    {
        if ($this->status !== 'active') {
            return false;
        }
        return !$this->expires_at || now()->lt($this->expires_at);
    }
}
