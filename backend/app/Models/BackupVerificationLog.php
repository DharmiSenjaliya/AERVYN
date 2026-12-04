<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class BackupVerificationLog extends Model
{
    use HasFactory;

    public $timestamps = false;

    protected $fillable = [
        'backup_code',
        'backup_type',
        'storage_location',
        'retention_policy',
        'retention_tier',
        'encrypted',
        'status',
        'lifecycle_state',
        'size_bytes',
        'checksum_sha256',
        'app_version',
        'git_commit',
        'migration_count',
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
            'size_bytes' => 'integer',
            'migration_count' => 'integer',
            'verified_steps' => 'array',
            'recorded_at' => 'datetime',
        ];
    }
}
