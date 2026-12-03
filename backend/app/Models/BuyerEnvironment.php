<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class BuyerEnvironment extends Model
{
    use HasFactory;

    protected $fillable = [
        'buyer_company',
        'environment_name',
        'deployment_type',
        'license_id',
        'backend_version',
        'frontend_version',
        'database_version',
        'branding_mode',
        'customizations',
        'license_status',
        'support_status',
        'notes',
    ];
}
