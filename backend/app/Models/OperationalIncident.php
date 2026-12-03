<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class OperationalIncident extends Model
{
    use HasFactory;

    protected $fillable = [
        'incident_code',
        'title',
        'severity',
        'description',
        'affected_system',
        'detected_at',
        'assigned_admin_id',
        'status',
        'resolution',
        'resolved_at',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'detected_at' => 'datetime',
            'resolved_at' => 'datetime',
        ];
    }

    public static function nextCode(): string
    {
        $prefix = 'INC-' . date('Y') . '-';
        $n = self::count() + 1;
        do {
            $code = $prefix . str_pad((string) $n, 4, '0', STR_PAD_LEFT);
            $n++;
        } while (self::where('incident_code', $code)->exists());
        return $code;
    }
}
