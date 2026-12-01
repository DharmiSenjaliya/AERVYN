<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasTable('commercial_licenses')) {
            Schema::create('commercial_licenses', function (Blueprint $table) {
                $table->id();
                $table->string('license_code', 64)->unique();
                $table->string('buyer_company', 160);
                $table->string('buyer_contact_name', 120)->nullable();
                $table->string('buyer_email', 160);
                $table->string('license_type', 40)->index();
                $table->string('product_version', 32)->default('1.1.2');
                $table->string('purchase_reference', 120)->nullable();
                $table->date('issued_at')->nullable();
                $table->date('expires_at')->nullable();
                $table->unsignedInteger('permitted_deployments')->default(1);
                $table->boolean('white_label_permitted')->default(false);
                $table->boolean('source_code_included')->default(false);
                $table->boolean('redistribution_permitted')->default(false);
                $table->boolean('exclusivity_granted')->default(false);
                $table->string('status', 32)->default('draft')->index();
                $table->string('handover_status', 40)->default('pending');
                $table->string('agreement_reference', 160)->nullable();
                $table->text('internal_notes')->nullable();
                $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
                $table->timestamps();

                $table->index('buyer_email', 'cl_buyer_email_idx');
            });
        }

        if (!Schema::hasTable('commercial_license_audit_logs')) {
            Schema::create('commercial_license_audit_logs', function (Blueprint $table) {
                $table->id();
                $table->foreignId('license_id')->nullable()->constrained('commercial_licenses')->nullOnDelete();
                $table->foreignId('actor_user_id')->nullable()->constrained('users')->nullOnDelete();
                $table->string('actor_name', 120)->nullable();
                $table->string('action', 64);
                $table->json('details')->nullable();
                $table->timestamp('created_at')->useCurrent();

                $table->index(['license_id', 'created_at'], 'clal_license_created_idx');
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('commercial_license_audit_logs');
        Schema::dropIfExists('commercial_licenses');
    }
};
