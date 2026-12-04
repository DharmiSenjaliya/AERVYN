<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class RetentionPolicy extends Model
{
    protected $fillable = [
        'category_key',
        'label',
        'target_table_or_path',
        'retention_days',
        'action_type',
        'auto_cleanup_enabled',
        'description',
        'last_run_at',
        'last_dry_run_at',
        'last_affected_count',
        'updated_by',
    ];

    protected function casts(): array
    {
        return [
            'retention_days' => 'integer',
            'auto_cleanup_enabled' => 'boolean',
            'last_run_at' => 'datetime',
            'last_dry_run_at' => 'datetime',
            'last_affected_count' => 'integer',
        ];
    }

    public static function ensureDefaults(): void
    {
        $defaults = config('privacy.retention_defaults', []);
        foreach ($defaults as $key => $cfg) {
            self::firstOrCreate(
                ['category_key' => $key],
                [
                    'label' => $cfg['label'],
                    'target_table_or_path' => $cfg['target_table_or_path'],
                    'retention_days' => $cfg['retention_days'],
                    'action_type' => $cfg['action_type'],
                    'auto_cleanup_enabled' => $cfg['auto_cleanup_enabled'],
                    'description' => $cfg['description'],
                ]
            );
        }
    }
}
