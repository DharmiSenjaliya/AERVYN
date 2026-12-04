<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class PlayerSaveSnapshot extends Model
{
    use HasFactory;

    public $timestamps = false;

    protected $fillable = [
        'user_id',
        'world_id',
        'save_slot',
        'save_version',
        'save_revision',
        'snapshot_reason',
        'status',
        'state_payload',
        'checksum_sha256',
        'created_at',
    ];

    protected function casts(): array
    {
        return [
            'save_slot' => 'integer',
            'save_version' => 'integer',
            'save_revision' => 'integer',
            'state_payload' => 'array',
            'created_at' => 'datetime',
        ];
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function hasValidChecksum(): bool
    {
        $payload = is_array($this->state_payload) ? $this->state_payload : [];
        return hash_equals((string) $this->checksum_sha256, self::computeChecksum($payload));
    }

    public static function computeChecksum(array $payload): string
    {
        ksort($payload);
        return hash('sha256', json_encode($payload, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE));
    }
}
