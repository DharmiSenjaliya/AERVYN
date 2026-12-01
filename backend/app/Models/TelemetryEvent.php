<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class TelemetryEvent extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'event_name',
        'user_id',
        'world_id',
        'save_slot',
        'metadata',
        'created_at',
    ];

    protected $casts = [
        'metadata' => 'array',
        'created_at' => 'datetime',
        'save_slot' => 'integer',
    ];
}
