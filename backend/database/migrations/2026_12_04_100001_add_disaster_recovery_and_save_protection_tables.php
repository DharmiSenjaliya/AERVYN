<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('player_progress')) {
            Schema::table('player_progress', function (Blueprint $table) {
                if (!Schema::hasColumn('player_progress', 'save_version')) {
                    $table->unsignedSmallInteger('save_version')->default(1)->after('save_revision');
                }
                if (!Schema::hasColumn('player_progress', 'last_valid_checkpoint')) {
                    $table->string('last_valid_checkpoint', 120)->nullable()->after('checkpoint_id');
                }
            });
        }

        if (!Schema::hasTable('player_save_snapshots')) {
            Schema::create('player_save_snapshots', function (Blueprint $table) {
                $table->id();
                $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
                $table->string('world_id', 32)->index();
                $table->unsignedTinyInteger('save_slot')->default(1)->index();
                $table->unsignedSmallInteger('save_version')->default(1);
                $table->unsignedInteger('save_revision')->default(1);
                $table->string('snapshot_reason', 40)->default('auto_pre_save');
                $table->string('status', 24)->default('VALID')->index(); // VALID | QUARANTINED | RESTORED
                $table->json('state_payload');
                $table->string('checksum_sha256', 64);
                $table->timestamp('created_at')->useCurrent()->index();

                $table->index(['user_id', 'world_id', 'save_slot'], 'idx_save_snapshots_user_world_slot');
            });
        }

        if (Schema::hasTable('backup_verification_logs')) {
            Schema::table('backup_verification_logs', function (Blueprint $table) {
                if (!Schema::hasColumn('backup_verification_logs', 'backup_code')) {
                    $table->string('backup_code', 48)->nullable()->after('id')->index();
                }
                if (!Schema::hasColumn('backup_verification_logs', 'lifecycle_state')) {
                    $table->string('lifecycle_state', 32)->default('CREATED')->after('status')->index(); // CREATED | VERIFIED | FAILED | EXPIRED | RESTORE_TESTED
                }
                if (!Schema::hasColumn('backup_verification_logs', 'size_bytes')) {
                    $table->unsignedBigInteger('size_bytes')->nullable()->after('lifecycle_state');
                }
                if (!Schema::hasColumn('backup_verification_logs', 'checksum_sha256')) {
                    $table->string('checksum_sha256', 64)->nullable()->after('size_bytes');
                }
                if (!Schema::hasColumn('backup_verification_logs', 'retention_tier')) {
                    $table->string('retention_tier', 24)->nullable()->after('retention_policy');
                }
                if (!Schema::hasColumn('backup_verification_logs', 'app_version')) {
                    $table->string('app_version', 32)->nullable()->after('retention_tier');
                }
                if (!Schema::hasColumn('backup_verification_logs', 'git_commit')) {
                    $table->string('git_commit', 48)->nullable()->after('app_version');
                }
                if (!Schema::hasColumn('backup_verification_logs', 'migration_count')) {
                    $table->unsignedInteger('migration_count')->nullable()->after('git_commit');
                }
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('backup_verification_logs')) {
            Schema::table('backup_verification_logs', function (Blueprint $table) {
                foreach (['backup_code', 'lifecycle_state', 'size_bytes', 'checksum_sha256', 'retention_tier', 'app_version', 'git_commit', 'migration_count'] as $col) {
                    if (Schema::hasColumn('backup_verification_logs', $col)) {
                        $table->dropColumn($col);
                    }
                }
            });
        }

        Schema::dropIfExists('player_save_snapshots');

        if (Schema::hasTable('player_progress')) {
            Schema::table('player_progress', function (Blueprint $table) {
                foreach (['save_version', 'last_valid_checkpoint'] as $col) {
                    if (Schema::hasColumn('player_progress', $col)) {
                        $table->dropColumn($col);
                    }
                }
            });
        }
    }
};
