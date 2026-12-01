<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class LiveEventNotificationPreference extends Model
{
    protected $fillable = [
        'user_id',
        'event_notifications',
        'challenge_notifications',
        'reward_notifications',
        'event_ending_notifications',
    ];

    protected $casts = [
        'event_notifications' => 'boolean',
        'challenge_notifications' => 'boolean',
        'reward_notifications' => 'boolean',
        'event_ending_notifications' => 'boolean',
    ];
}
