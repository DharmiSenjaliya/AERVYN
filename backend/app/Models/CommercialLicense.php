<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class CommercialLicense extends Model
{
    public const LICENSE_TYPES = [
        'full_ownership',
        'non_exclusive',
        'exclusive',
        'white_label',
        'custom',
    ];

    public const STATUSES = [
        'draft',
        'active',
        'suspended',
        'revoked',
        'expired',
    ];

    public const HANDOVER_STATUSES = [
        'pending',
        'package_delivered',
        'verified',
        'accepted',
    ];

    protected $fillable = [
        'license_code',
        'buyer_company',
        'buyer_contact_name',
        'buyer_email',
        'license_type',
        'product_version',
        'purchase_reference',
        'issued_at',
        'expires_at',
        'permitted_deployments',
        'white_label_permitted',
        'source_code_included',
        'redistribution_permitted',
        'exclusivity_granted',
        'status',
        'handover_status',
        'agreement_reference',
        'internal_notes',
        'created_by',
    ];

    protected $casts = [
        'issued_at' => 'date:Y-m-d',
        'expires_at' => 'date:Y-m-d',
        'permitted_deployments' => 'integer',
        'white_label_permitted' => 'boolean',
        'source_code_included' => 'boolean',
        'redistribution_permitted' => 'boolean',
        'exclusivity_granted' => 'boolean',
    ];

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function auditLogs(): HasMany
    {
        return $this->hasMany(CommercialLicenseAuditLog::class, 'license_id')->latest('id');
    }
}
