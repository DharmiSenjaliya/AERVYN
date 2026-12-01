<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('telemetry_events')) {
            Schema::table('telemetry_events', function (Blueprint $table) {
                if (!Schema::hasColumn('telemetry_events', 'session_id')) {
                    $table->unsignedBigInteger('session_id')->nullable()->after('user_id')->index();
                }
                if (!Schema::hasColumn('telemetry_events', 'mission_id')) {
                    $table->string('mission_id', 64)->nullable()->after('world_id')->index();
                }
                if (!Schema::hasColumn('telemetry_events', 'event_id')) {
                    $table->unsignedBigInteger('event_id')->nullable()->after('mission_id')->index();
                }
                if (!Schema::hasColumn('telemetry_events', 'app_version')) {
                    $table->string('app_version', 24)->nullable()->after('event_id')->index();
                }
                if (!Schema::hasColumn('telemetry_events', 'platform_category')) {
                    $table->string('platform_category', 24)->nullable()->after('app_version');
                }
                if (!Schema::hasColumn('telemetry_events', 'browser_category')) {
                    $table->string('browser_category', 32)->nullable()->after('platform_category');
                }
                if (!Schema::hasColumn('telemetry_events', 'occurred_at')) {
                    $table->timestamp('occurred_at')->nullable()->after('metadata')->index();
                }
            });

            DB::statement('UPDATE telemetry_events SET occurred_at = created_at WHERE occurred_at IS NULL');

            $existingIndexes = collect(DB::select('SHOW INDEX FROM telemetry_events'))->pluck('Key_name')->all();
            Schema::table('telemetry_events', function (Blueprint $table) use ($existingIndexes) {
                if (!in_array('telemetry_event_name_created_idx', $existingIndexes, true)) {
                    $table->index(['event_name', 'created_at'], 'telemetry_event_name_created_idx');
                }
                if (!in_array('telemetry_user_occurred_idx', $existingIndexes, true)) {
                    $table->index(['user_id', 'occurred_at'], 'telemetry_user_occurred_idx');
                }
            });
        }

        if (!Schema::hasTable('application_errors')) {
            Schema::create('application_errors', function (Blueprint $table) {
                $table->id();
                $table->string('error_source', 24)->default('frontend')->index(); // frontend|backend|api|save|asset|auth
                $table->string('error_type', 64)->index();
                $table->string('endpoint', 160)->nullable();
                $table->string('component', 120)->nullable();
                $table->string('message_summary', 240);
                $table->unsignedSmallInteger('status_code')->nullable();
                $table->string('browser_category', 32)->nullable();
                $table->string('platform_category', 24)->nullable();
                $table->string('app_version', 24)->nullable()->index();
                $table->unsignedBigInteger('user_id')->nullable()->index();
                $table->unsignedBigInteger('session_id')->nullable()->index();
                $table->boolean('is_resolved')->default(false)->index();
                $table->timestamp('occurred_at')->useCurrent()->index();
                $table->timestamp('created_at')->useCurrent();

                $table->index(['is_resolved', 'occurred_at'], 'app_errors_resolved_occ_idx');
                $table->index(['error_type', 'occurred_at'], 'app_errors_type_occ_idx');
            });
        }

        if (!Schema::hasTable('analytics_alerts')) {
            Schema::create('analytics_alerts', function (Blueprint $table) {
                $table->id();
                $table->string('alert_key', 64)->index();
                $table->string('severity', 20)->default('warning'); // info|warning|critical
                $table->string('title', 160);
                $table->string('metric_value', 64);
                $table->string('threshold_value', 64);
                $table->json('details')->nullable();
                $table->boolean('is_acknowledged')->default(false)->index();
                $table->timestamp('detected_at')->useCurrent();
                $table->timestamp('created_at')->useCurrent();
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('analytics_alerts');
        Schema::dropIfExists('application_errors');

        if (Schema::hasTable('telemetry_events')) {
            $existingIndexes = collect(DB::select('SHOW INDEX FROM telemetry_events'))->pluck('Key_name')->all();
            Schema::table('telemetry_events', function (Blueprint $table) use ($existingIndexes) {
                if (in_array('telemetry_event_name_created_idx', $existingIndexes, true)) {
                    $table->dropIndex('telemetry_event_name_created_idx');
                }
                if (in_array('telemetry_user_occurred_idx', $existingIndexes, true)) {
                    $table->dropIndex('telemetry_user_occurred_idx');
                }
                foreach (['session_id', 'mission_id', 'event_id', 'app_version', 'platform_category', 'browser_category', 'occurred_at'] as $col) {
                    if (Schema::hasColumn('telemetry_events', $col)) {
                        $table->dropColumn($col);
                    }
                }
            });
        }
    }
};
