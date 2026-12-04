<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;

class DataRequest extends Model
{
    protected $fillable = [
        'request_code',
        'user_id',
        'request_type',
        'status',
        'verification_method',
        'verified_at',
        'requested_at',
        'processed_at',
        'completed_at',
        'rejection_reason',
        'handled_by',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'verified_at' => 'datetime',
            'requested_at' => 'datetime',
            'processed_at' => 'datetime',
            'completed_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function handler(): BelongsTo
    {
        return $this->belongsTo(User::class, 'handled_by');
    }

    public function exportJob(): HasOne
    {
        return $this->hasOne(DataExportJob::class, 'data_request_id');
    }

    public static function nextCode(): string
    {
        $maxId = (int) (self::max('id') ?? 0) + 1;
        return 'DSR-' . str_pad((string) $maxId, 5, '0', STR_PAD_LEFT);
    }
}
