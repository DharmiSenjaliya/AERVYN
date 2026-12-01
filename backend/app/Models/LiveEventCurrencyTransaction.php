<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class LiveEventCurrencyTransaction extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'user_id',
        'event_id',
        'amount',
        'balance_after',
        'transaction_type',
        'source',
        'reference_id',
        'created_at',
    ];

    protected $casts = [
        'amount' => 'integer',
        'balance_after' => 'integer',
        'created_at' => 'datetime',
    ];
}
