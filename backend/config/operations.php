<?php

return [
    'retention' => [
        'daily' => (int) env('AERVYN_BACKUP_RETENTION_DAILY', 7),
        'weekly' => (int) env('AERVYN_BACKUP_RETENTION_WEEKLY', 4),
        'monthly' => (int) env('AERVYN_BACKUP_RETENTION_MONTHLY', 6),
    ],

    'pitr_status' => env('AERVYN_PITR_STATUS', 'INFRASTRUCTURE_DEPENDENT'),
    'backup_encryption' => env('AERVYN_BACKUP_ENCRYPTION', 'INFRASTRUCTURE_DEPENDENT'),

    'targets' => [
        'rpo_minutes' => (int) env('AERVYN_RPO_MINUTES', 1440), // Default realistic target for daily scheduled dumps
        'rto_minutes' => (int) env('AERVYN_RTO_MINUTES', 120),  // Realistic single-host / VPS clean restore target
    ],

    'save_snapshots' => [
        'max_auto_per_slot_world' => (int) env('AERVYN_MAX_SAVE_SNAPSHOTS', 5),
        'current_save_version' => 1,
    ],
];
