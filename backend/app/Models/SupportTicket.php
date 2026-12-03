<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SupportTicket extends Model
{
    use HasFactory;

    public const CATEGORIES = [
        'Installation',
        'Deployment',
        'Gameplay',
        'Admin',
        'API',
        'Database',
        'Performance',
        'Security',
        'White-label',
        'Customization',
        'Billing/Commercial',
        'Documentation',
        'Other',
    ];

    public const STATUSES = [
        'OPEN',
        'IN PROGRESS',
        'WAITING FOR BUYER',
        'WAITING FOR DEVELOPMENT',
        'RESOLVED',
        'CLOSED',
    ];

    public const PRIORITIES = ['P0', 'P1', 'P2', 'P3'];

    protected $fillable = [
        'ticket_code',
        'buyer_user_id',
        'buyer_name',
        'buyer_email',
        'buyer_company',
        'subject',
        'category',
        'priority',
        'description',
        'attachment_path',
        'attachment_original_name',
        'attachment_mime',
        'status',
        'request_classification',
        'billing_assessment',
        'assigned_admin_id',
        'internal_notes',
        'buyer_visible_response',
        'documentation_link',
        'replies',
        'resolved_at',
    ];

    protected function casts(): array
    {
        return [
            'replies' => 'array',
            'resolved_at' => 'datetime',
        ];
    }

    public function buyer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'buyer_user_id');
    }

    public function assignedAdmin(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_admin_id');
    }

    public static function nextCode(): string
    {
        $prefix = 'AERVYN-SUP-' . date('Y') . '-';
        $n = self::count() + 1;
        do {
            $code = $prefix . str_pad((string) $n, 4, '0', STR_PAD_LEFT);
            $n++;
        } while (self::where('ticket_code', $code)->exists());
        return $code;
    }

    /**
     * Strip admin-only fields (internal_notes, assigned_admin_id) for buyer responses.
     */
    public function toBuyerSafeArray(): array
    {
        return [
            'id' => $this->id,
            'ticket_code' => $this->ticket_code,
            'subject' => $this->subject,
            'category' => $this->category,
            'priority' => $this->priority,
            'description' => $this->description,
            'has_attachment' => !empty($this->attachment_path),
            'attachment_original_name' => $this->attachment_original_name,
            'status' => $this->status,
            'request_classification' => $this->request_classification,
            'billing_assessment' => $this->billing_assessment,
            'buyer_visible_response' => $this->buyer_visible_response,
            'documentation_link' => $this->documentation_link,
            'replies' => $this->replies ?? [],
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
            'resolved_at' => $this->resolved_at?->toIso8601String(),
        ];
    }
}
