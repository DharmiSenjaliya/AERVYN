<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class LiveEventTemplate extends Model
{
    protected $fillable = [
        'name',
        'slug',
        'category',
        'description',
        'default_event_type',
        'default_challenges',
        'default_modifiers',
        'is_active',
        'created_by',
    ];

    protected $casts = [
        'default_challenges' => 'array',
        'default_modifiers' => 'array',
        'is_active' => 'boolean',
    ];
}
