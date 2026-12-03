<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class SoftwareRelease extends Model
{
    use HasFactory;

    protected $fillable = [
        'version',
        'release_type',
        'release_date',
        'summary',
        'changes',
        'bug_fixes',
        'security_fixes',
        'database_changes',
        'migration_requirements',
        'rollback_notes',
        'compatibility',
        'save_compatibility_verified',
        'status',
        'created_by',
    ];

    protected function casts(): array
    {
        return [
            'release_date' => 'date',
            'save_compatibility_verified' => 'boolean',
        ];
    }
}
