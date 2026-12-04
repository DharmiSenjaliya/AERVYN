<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class DataExportJob extends Model
{
    protected $fillable = [
        'data_request_id',
        'user_id',
        'format',
        'status',
        'file_path',
        'file_size_bytes',
        'checksum_sha256',
        'download_token_hash',
        'expires_at',
        'download_count',
        'last_downloaded_at',
    ];

    protected $hidden = [
        'file_path',
        'download_token_hash',
    ];

    protected function casts(): array
    {
        return [
            'file_size_bytes' => 'integer',
            'download_count' => 'integer',
            'expires_at' => 'datetime',
            'last_downloaded_at' => 'datetime',
        ];
    }

    public function dataRequest(): BelongsTo
    {
        return $this->belongsTo(DataRequest::class, 'data_request_id');
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function isExpired(): bool
    {
        return $this->status === 'EXPIRED' || ($this->expires_at !== null && $this->expires_at->isPast());
    }
}
