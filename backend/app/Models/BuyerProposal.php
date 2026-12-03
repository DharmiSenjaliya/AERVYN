<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class BuyerProposal extends Model
{
    use HasFactory;

    public const LEGAL_DISCLAIMER = 'Commercial terms are subject to final agreement between the parties.';

    protected $fillable = [
        'proposal_code',
        'inquiry_id',
        'created_by',
        'buyer_company',
        'buyer_contact_name',
        'buyer_email',
        'buyer_type',
        'package_tier',
        'license_model',
        'status',
        'scope_breakdown',
        'estimate_items',
        'currency',
        'total_amount',
        'deployment_target',
        'support_plan',
        'estimated_timeline',
        'valid_until',
        'commercial_notes',
        'sent_at',
    ];

    protected function casts(): array
    {
        return [
            'scope_breakdown' => 'array',
            'estimate_items' => 'array',
            'total_amount' => 'decimal:2',
            'valid_until' => 'date',
            'sent_at' => 'datetime',
        ];
    }

    public function inquiry(): BelongsTo
    {
        return $this->belongsTo(BuyerInquiry::class, 'inquiry_id');
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public static function nextProposalCode(): string
    {
        $prefix = 'AERVYN-PROP-' . date('Y') . '-';
        $count = self::count() + 1;
        do {
            $candidate = $prefix . str_pad((string) $count, 4, '0', STR_PAD_LEFT);
            $count++;
        } while (self::where('proposal_code', $candidate)->exists());

        return $candidate;
    }
}
