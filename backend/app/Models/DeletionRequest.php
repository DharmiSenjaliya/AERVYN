<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class DeletionRequest extends Model
{
    protected $fillable = [
        'deletion_code',
        'data_request_id',
        'user_id',
        'subject_ref',
        'status',
        'reauthenticated_at',
        'confirmation_phrase',
        'grace_period_ends_at',
        'cancelled_at',
        'processed_at',
        'completed_at',
        'summary_notes',
        'handled_by',
    ];

    protected $hidden = [
        'confirmation_phrase',
    ];

    protected function casts(): array
    {
        return [
            'reauthenticated_at' => 'datetime',
            'grace_period_ends_at' => 'datetime',
            'cancelled_at' => 'datetime',
            'processed_at' => 'datetime',
            'completed_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function dataRequest(): BelongsTo
    {
        return $this->belongsTo(DataRequest::class, 'data_request_id');
    }

    public static function nextCode(): string
    {
        $maxId = (int) (self::max('id') ?? 0) + 1;
        return 'DEL-' . str_pad((string) $maxId, 5, '0', STR_PAD_LEFT);
    }
}
