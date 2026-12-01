<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class BuyerInquiry extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
        'email',
        'phone',
        'company',
        'country',
        'inquiry_type',
        'interested_package',
        'project_requirements',
        'budget_range',
        'preferred_contact',
        'message',
        'status',
        'priority',
        'assigned_admin_id',
        'admin_notes',
        'follow_up_date',
        'follow_up_notes',
        'last_contacted_at',
        'status_history',
        'ip_address',
    ];

    protected function casts(): array
    {
        return [
            'follow_up_date' => 'date',
            'last_contacted_at' => 'datetime',
            'status_history' => 'array',
            'created_at' => 'datetime',
            'updated_at' => 'datetime',
        ];
    }
}
