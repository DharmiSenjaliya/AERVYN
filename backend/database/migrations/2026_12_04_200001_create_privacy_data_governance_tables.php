<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('users')) {
            Schema::table('users', function (Blueprint $table) {
                if (!Schema::hasColumn('users', 'deletion_status')) {
                    $table->string('deletion_status', 24)->default('NONE')->after('is_banned')->index(); // NONE | PENDING | PROCESSING | COMPLETED
                }
                if (!Schema::hasColumn('users', 'deletion_scheduled_for')) {
                    $table->timestamp('deletion_scheduled_for')->nullable()->after('deletion_status');
                }
                if (!Schema::hasColumn('users', 'anonymized_at')) {
                    $table->timestamp('anonymized_at')->nullable()->after('deletion_scheduled_for');
                }
            });
        }

        if (Schema::hasTable('player_privacy_settings')) {
            Schema::table('player_privacy_settings', function (Blueprint $table) {
                if (!Schema::hasColumn('player_privacy_settings', 'show_activity_feed')) {
                    $table->boolean('show_activity_feed')->default(true)->after('show_challenge_statistics');
                }
                if (!Schema::hasColumn('player_privacy_settings', 'allow_social_notifications')) {
                    $table->boolean('allow_social_notifications')->default(true)->after('show_activity_feed');
                }
                if (!Schema::hasColumn('player_privacy_settings', 'allow_optional_analytics')) {
                    $table->boolean('allow_optional_analytics')->default(false)->after('allow_social_notifications');
                }
                if (!Schema::hasColumn('player_privacy_settings', 'allow_marketing_emails')) {
                    $table->boolean('allow_marketing_emails')->default(false)->after('allow_optional_analytics');
                }
            });
        }

        if (!Schema::hasTable('privacy_consents')) {
            Schema::create('privacy_consents', function (Blueprint $table) {
                $table->id();
                $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
                $table->string('subject_email_hash', 64)->nullable()->index();
                $table->string('category', 48)->index(); // essential | optional_analytics | marketing_communications
                $table->boolean('granted')->default(false)->index();
                $table->string('policy_version', 32);
                $table->string('consent_source', 64)->default('player_privacy_center');
                $table->string('ip_hash', 64)->nullable();
                $table->timestamp('consented_at')->nullable();
                $table->timestamp('withdrawn_at')->nullable();
                $table->timestamps();

                $table->index(['user_id', 'category'], 'idx_privacy_consents_user_cat');
            });
        }

        if (!Schema::hasTable('data_requests')) {
            Schema::create('data_requests', function (Blueprint $table) {
                $table->id();
                $table->string('request_code', 32)->unique();
                $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
                $table->string('request_type', 32)->index(); // ACCESS_EXPORT | DELETION | RECTIFICATION
                $table->string('status', 32)->default('PENDING')->index(); // PENDING_VERIFICATION | PENDING | PROCESSING | READY | SCHEDULED | COMPLETED | CANCELLED | REJECTED
                $table->string('verification_method', 48)->nullable();
                $table->timestamp('verified_at')->nullable();
                $table->timestamp('requested_at')->useCurrent();
                $table->timestamp('processed_at')->nullable();
                $table->timestamp('completed_at')->nullable();
                $table->string('rejection_reason', 500)->nullable();
                $table->foreignId('handled_by')->nullable()->constrained('users')->nullOnDelete();
                $table->text('notes')->nullable();
                $table->timestamps();
            });
        }

        if (!Schema::hasTable('data_export_jobs')) {
            Schema::create('data_export_jobs', function (Blueprint $table) {
                $table->id();
                $table->foreignId('data_request_id')->constrained('data_requests')->cascadeOnDelete();
                $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
                $table->string('format', 16)->default('json');
                $table->string('status', 24)->default('PENDING')->index(); // PENDING | PROCESSING | READY | EXPIRED | FAILED
                $table->string('file_path', 255)->nullable();
                $table->unsignedBigInteger('file_size_bytes')->nullable();
                $table->string('checksum_sha256', 64)->nullable();
                $table->string('download_token_hash', 64)->nullable()->index();
                $table->timestamp('expires_at')->nullable()->index();
                $table->unsignedInteger('download_count')->default(0);
                $table->timestamp('last_downloaded_at')->nullable();
                $table->timestamps();
            });
        }

        if (!Schema::hasTable('deletion_requests')) {
            Schema::create('deletion_requests', function (Blueprint $table) {
                $table->id();
                $table->string('deletion_code', 32)->unique();
                $table->foreignId('data_request_id')->nullable()->constrained('data_requests')->nullOnDelete();
                $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
                $table->string('subject_ref', 64)->index();
                $table->string('status', 24)->default('SCHEDULED')->index(); // PENDING | SCHEDULED | PROCESSING | COMPLETED | CANCELLED | REJECTED
                $table->timestamp('reauthenticated_at')->nullable();
                $table->string('confirmation_phrase', 64)->nullable();
                $table->timestamp('grace_period_ends_at')->nullable()->index();
                $table->timestamp('cancelled_at')->nullable();
                $table->timestamp('processed_at')->nullable();
                $table->timestamp('completed_at')->nullable();
                $table->text('summary_notes')->nullable();
                $table->foreignId('handled_by')->nullable()->constrained('users')->nullOnDelete();
                $table->timestamps();
            });
        }

        if (!Schema::hasTable('retention_policies')) {
            Schema::create('retention_policies', function (Blueprint $table) {
                $table->id();
                $table->string('category_key', 64)->unique();
                $table->string('label', 120);
                $table->string('target_table_or_path', 180);
                $table->unsignedInteger('retention_days')->default(90);
                $table->string('action_type', 24)->default('DELETE'); // DELETE | ANONYMIZE | EXPIRE
                $table->boolean('auto_cleanup_enabled')->default(false);
                $table->text('description')->nullable();
                $table->timestamp('last_run_at')->nullable();
                $table->timestamp('last_dry_run_at')->nullable();
                $table->unsignedInteger('last_affected_count')->nullable();
                $table->foreignId('updated_by')->nullable()->constrained('users')->nullOnDelete();
                $table->timestamps();
            });
        }

        if (!Schema::hasTable('privacy_audit_logs')) {
            Schema::create('privacy_audit_logs', function (Blueprint $table) {
                $table->id();
                $table->foreignId('actor_user_id')->nullable()->constrained('users')->nullOnDelete();
                $table->string('actor_role', 32)->default('system');
                $table->unsignedBigInteger('target_user_id')->nullable()->index();
                $table->string('action', 64)->index();
                $table->string('entity_type', 64)->nullable();
                $table->string('entity_id', 64)->nullable();
                $table->json('metadata')->nullable();
                $table->timestamp('created_at')->useCurrent()->index();
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('privacy_audit_logs');
        Schema::dropIfExists('retention_policies');
        Schema::dropIfExists('deletion_requests');
        Schema::dropIfExists('data_export_jobs');
        Schema::dropIfExists('data_requests');
        Schema::dropIfExists('privacy_consents');

        if (Schema::hasTable('player_privacy_settings')) {
            Schema::table('player_privacy_settings', function (Blueprint $table) {
                foreach (['show_activity_feed', 'allow_social_notifications', 'allow_optional_analytics', 'allow_marketing_emails'] as $col) {
                    if (Schema::hasColumn('player_privacy_settings', $col)) {
                        $table->dropColumn($col);
                    }
                }
            });
        }

        if (Schema::hasTable('users')) {
            Schema::table('users', function (Blueprint $table) {
                foreach (['deletion_status', 'deletion_scheduled_for', 'anonymized_at'] as $col) {
                    if (Schema::hasColumn('users', $col)) {
                        $table->dropColumn($col);
                    }
                }
            });
        }
    }
};
