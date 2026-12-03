<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // 1. Enhance existing application_errors with environment, severity, and resolution workflow state
        if (Schema::hasTable('application_errors')) {
            Schema::table('application_errors', function (Blueprint $table) {
                if (!Schema::hasColumn('application_errors', 'environment')) {
                    $table->string('environment', 32)->nullable()->after('error_source');
                }
                if (!Schema::hasColumn('application_errors', 'severity')) {
                    $table->string('severity', 16)->default('medium')->after('status_code');
                }
                if (!Schema::hasColumn('application_errors', 'resolution_state')) {
                    $table->string('resolution_state', 24)->default('NEW')->after('is_resolved');
                    $table->index('resolution_state', 'ae_resolution_state_idx');
                }
            });
        }

        // 2. Post-sale Buyer / Support Tickets (strictly isolated from internal notes)
        if (!Schema::hasTable('support_tickets')) {
            Schema::create('support_tickets', function (Blueprint $table) {
                $table->id();
                $table->string('ticket_code', 64)->unique();
                $table->foreignId('buyer_user_id')->nullable()->constrained('users')->nullOnDelete();
                $table->string('buyer_name', 120);
                $table->string('buyer_email', 160);
                $table->string('buyer_company', 160)->nullable();
                $table->string('subject', 180);
                $table->string('category', 48)->index();
                $table->string('priority', 8)->default('P2')->index(); // P0, P1, P2, P3
                $table->text('description');
                $table->string('attachment_path', 255)->nullable();
                $table->string('attachment_original_name', 180)->nullable();
                $table->string('attachment_mime', 80)->nullable();
                $table->string('status', 32)->default('OPEN')->index(); // OPEN, IN PROGRESS, WAITING FOR BUYER, WAITING FOR DEVELOPMENT, RESOLVED, CLOSED
                $table->string('request_classification', 32)->default('Bug'); // Bug, Maintenance, Configuration, Customization, New Feature
                $table->string('billing_assessment', 32)->default('Included'); // Included, Paid, Requires Proposal
                $table->foreignId('assigned_admin_id')->nullable()->constrained('users')->nullOnDelete();
                $table->text('internal_notes')->nullable();
                $table->text('buyer_visible_response')->nullable();
                $table->string('documentation_link', 255)->nullable();
                $table->json('replies')->nullable();
                $table->timestamp('resolved_at')->nullable();
                $table->timestamps();

                $table->index(['buyer_user_id', 'status'], 'st_buyer_status_idx');
            });
        }

        // 3. Operational Incident Management
        if (!Schema::hasTable('operational_incidents')) {
            Schema::create('operational_incidents', function (Blueprint $table) {
                $table->id();
                $table->string('incident_code', 64)->unique();
                $table->string('title', 180);
                $table->string('severity', 8)->default('P2')->index(); // P0, P1, P2, P3
                $table->text('description');
                $table->string('affected_system', 120);
                $table->timestamp('detected_at')->useCurrent();
                $table->foreignId('assigned_admin_id')->nullable()->constrained('users')->nullOnDelete();
                $table->string('status', 24)->default('OPEN')->index(); // OPEN, INVESTIGATING, MITIGATED, RESOLVED, CLOSED
                $table->text('resolution')->nullable();
                $table->timestamp('resolved_at')->nullable();
                $table->text('notes')->nullable();
                $table->timestamps();
            });
        }

        // 4. Scheduled Maintenance Windows
        if (!Schema::hasTable('scheduled_maintenances')) {
            Schema::create('scheduled_maintenances', function (Blueprint $table) {
                $table->id();
                $table->string('title', 180);
                $table->timestamp('start_time');
                $table->timestamp('expected_end')->nullable();
                $table->string('reason', 255);
                $table->string('affected_services', 180)->default('Game API, Player Portal, Social Hub');
                $table->text('public_message')->nullable();
                $table->text('internal_notes')->nullable();
                $table->string('status', 24)->default('scheduled')->index(); // scheduled, active, completed, cancelled
                $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
                $table->timestamps();
            });
        }

        // 5. Release Management & Compatibility Records
        if (!Schema::hasTable('software_releases')) {
            Schema::create('software_releases', function (Blueprint $table) {
                $table->id();
                $table->string('version', 40)->unique();
                $table->string('release_type', 16)->default('MINOR'); // MAJOR, MINOR, PATCH, HOTFIX
                $table->date('release_date');
                $table->string('summary', 255);
                $table->text('changes')->nullable();
                $table->text('bug_fixes')->nullable();
                $table->text('security_fixes')->nullable();
                $table->text('database_changes')->nullable();
                $table->text('migration_requirements')->nullable();
                $table->text('rollback_notes')->nullable();
                $table->string('compatibility', 180)->nullable();
                $table->boolean('save_compatibility_verified')->default(true);
                $table->string('status', 24)->default('released')->index(); // draft, staged, released, rolled_back
                $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
                $table->timestamps();
            });
        }

        // 6. White-Label & Buyer Environment Records (Zero secrets)
        if (!Schema::hasTable('buyer_environments')) {
            Schema::create('buyer_environments', function (Blueprint $table) {
                $table->id();
                $table->string('buyer_company', 160);
                $table->string('environment_name', 80)->default('Production');
                $table->string('deployment_type', 64)->default('Self-Hosted VPS');
                $table->foreignId('license_id')->nullable()->constrained('commercial_licenses')->nullOnDelete();
                $table->string('backend_version', 40)->default('1.1.2');
                $table->string('frontend_version', 40)->default('1.1.2');
                $table->string('database_version', 64)->default('MySQL 8.0+ / MariaDB 10.11+');
                $table->string('branding_mode', 48)->default('Standard AERVYN');
                $table->text('customizations')->nullable();
                $table->string('license_status', 24)->default('ACTIVE')->index(); // ACTIVE, EXPIRING, EXPIRED, SUSPENDED, TERMINATED
                $table->string('support_status', 48)->default('Standard Handover');
                $table->text('notes')->nullable();
                $table->timestamps();
            });
        }

        // 7. Backup & Restore Verification Logs
        if (!Schema::hasTable('backup_verification_logs')) {
            Schema::create('backup_verification_logs', function (Blueprint $table) {
                $table->id();
                $table->string('backup_type', 32)->default('database'); // database, files, full
                $table->string('storage_location', 180);
                $table->string('retention_policy', 80)->nullable();
                $table->boolean('encrypted')->default(false);
                $table->string('status', 24)->default('PASS'); // PASS, WARNING, FAIL
                $table->boolean('restore_verified')->default(false);
                $table->json('verified_steps')->nullable();
                $table->text('notes')->nullable();
                $table->foreignId('recorded_by')->nullable()->constrained('users')->nullOnDelete();
                $table->timestamp('recorded_at')->useCurrent();
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('backup_verification_logs');
        Schema::dropIfExists('buyer_environments');
        Schema::dropIfExists('software_releases');
        Schema::dropIfExists('scheduled_maintenances');
        Schema::dropIfExists('operational_incidents');
        Schema::dropIfExists('support_tickets');

        if (Schema::hasTable('application_errors')) {
            Schema::table('application_errors', function (Blueprint $table) {
                foreach (['environment', 'severity', 'resolution_state'] as $col) {
                    if (Schema::hasColumn('application_errors', $col)) {
                        $table->dropColumn($col);
                    }
                }
            });
        }
    }
};
