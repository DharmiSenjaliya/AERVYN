<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class LiveEventAuditLog extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'actor_id',
        'actor_name',
        'action',
        'target_type',
        'target_id',
        'before_state',
        'after_state',
        'ip_address',
        'created_at',
    ];

    protected $casts = [
        'before_state' => 'array',
        'after_state' => 'array',
        'created_at' => 'datetime',
    ];
}
