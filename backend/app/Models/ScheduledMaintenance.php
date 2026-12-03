<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class ScheduledMaintenance extends Model
{
    use HasFactory;

    protected $fillable = [
        'title',
        'start_time',
        'expected_end',
        'reason',
        'affected_services',
        'public_message',
        'internal_notes',
        'status',
        'created_by',
    ];

    protected function casts(): array
    {
        return [
            'start_time' => 'datetime',
            'expected_end' => 'datetime',
        ];
    }
}
