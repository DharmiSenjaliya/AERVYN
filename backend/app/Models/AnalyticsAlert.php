<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AnalyticsAlert extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'alert_key',
        'severity',
        'title',
        'metric_value',
        'threshold_value',
        'details',
        'is_acknowledged',
        'detected_at',
        'created_at',
    ];

    protected $casts = [
        'details' => 'array',
        'is_acknowledged' => 'boolean',
        'detected_at' => 'datetime',
        'created_at' => 'datetime',
    ];
}
