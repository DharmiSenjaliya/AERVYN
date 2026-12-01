<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Auth;

class CommercialLicenseAuditLog extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'license_id',
        'actor_user_id',
        'actor_name',
        'action',
        'details',
        'created_at',
    ];

    protected $casts = [
        'details' => 'array',
        'created_at' => 'datetime',
    ];

    public function license(): BelongsTo
    {
        return $this->belongsTo(CommercialLicense::class, 'license_id');
    }

    public static function record(?int $licenseId, string $action, array $details = []): self
    {
        $actor = Auth::user();

        return self::create([
            'license_id' => $licenseId,
            'actor_user_id' => $actor?->id,
            'actor_name' => $actor?->name ?? 'System',
            'action' => $action,
            'details' => $details,
            'created_at' => now(),
        ]);
    }
}
