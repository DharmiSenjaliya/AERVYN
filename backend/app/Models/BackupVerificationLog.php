<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class BackupVerificationLog extends Model
{
    use HasFactory;

    public $timestamps = false;

    protected $fillable = [
        'backup_type',
        'storage_location',
        'retention_policy',
        'encrypted',
        'status',
        'restore_verified',
        'verified_steps',
        'notes',
        'recorded_by',
        'recorded_at',
    ];

    protected function casts(): array
    {
        return [
            'encrypted' => 'boolean',
            'restore_verified' => 'boolean',
            'verified_steps' => 'array',
            'recorded_at' => 'datetime',
        ];
    }
}
