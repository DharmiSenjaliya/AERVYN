<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class TelemetryEvent extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'event_name',
        'user_id',
        'session_id',
        'world_id',
        'mission_id',
        'event_id',
        'app_version',
        'platform_category',
        'browser_category',
        'save_slot',
        'metadata',
        'occurred_at',
        'created_at',
    ];

    protected $casts = [
        'metadata' => 'array',
        'occurred_at' => 'datetime',
        'created_at' => 'datetime',
        'save_slot' => 'integer',
    ];
}
