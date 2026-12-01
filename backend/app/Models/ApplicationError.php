<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ApplicationError extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'error_source',
        'error_type',
        'endpoint',
        'component',
        'message_summary',
        'status_code',
        'browser_category',
        'platform_category',
        'app_version',
        'user_id',
        'session_id',
        'is_resolved',
        'occurred_at',
        'created_at',
    ];

    protected $casts = [
        'status_code' => 'integer',
        'is_resolved' => 'boolean',
        'occurred_at' => 'datetime',
        'created_at' => 'datetime',
    ];
}
