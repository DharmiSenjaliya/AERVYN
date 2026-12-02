<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ContentModuleVersion extends Model
{
    protected $fillable = [
        'module_id',
        'version',
        'change_summary',
        'status_at_snapshot',
        'snapshot_payload',
        'is_current',
        'created_by',
        'published_at',
    ];

    protected function casts(): array
    {
        return [
            'snapshot_payload' => 'array',
            'is_current' => 'boolean',
            'published_at' => 'datetime',
        ];
    }

    public function module(): BelongsTo
    {
        return $this->belongsTo(ContentModule::class, 'module_id');
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}
