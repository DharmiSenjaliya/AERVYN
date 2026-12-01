<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('buyer_inquiries')) {
            Schema::table('buyer_inquiries', function (Blueprint $table) {
                if (!Schema::hasColumn('buyer_inquiries', 'interested_package')) {
                    $table->string('interested_package', 100)->nullable()->after('inquiry_type');
                }
                if (!Schema::hasColumn('buyer_inquiries', 'project_requirements')) {
                    $table->text('project_requirements')->nullable()->after('interested_package');
                }
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('buyer_inquiries')) {
            Schema::table('buyer_inquiries', function (Blueprint $table) {
                if (Schema::hasColumn('buyer_inquiries', 'interested_package')) {
                    $table->dropColumn('interested_package');
                }
                if (Schema::hasColumn('buyer_inquiries', 'project_requirements')) {
                    $table->dropColumn('project_requirements');
                }
            });
        }
    }
};
