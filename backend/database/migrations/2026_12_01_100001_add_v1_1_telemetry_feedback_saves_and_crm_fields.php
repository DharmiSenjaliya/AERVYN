<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasTable('telemetry_events')) {
            Schema::create('telemetry_events', function (Blueprint $table) {
                $table->id();
                $table->string('event_name', 64)->index();
                $table->unsignedBigInteger('user_id')->nullable()->index();
                $table->string('world_id', 32)->nullable()->index();
                $table->unsignedTinyInteger('save_slot')->nullable();
                $table->json('metadata')->nullable();
                $table->timestamp('created_at')->useCurrent()->index();
            });
        }

        if (Schema::hasTable('feedback')) {
            Schema::table('feedback', function (Blueprint $table) {
                if (!Schema::hasColumn('feedback', 'priority')) {
                    $table->string('priority', 24)->default('medium')->after('status');
                }
                if (!Schema::hasColumn('feedback', 'device_info')) {
                    $table->string('device_info', 300)->nullable()->after('message');
                }
                if (!Schema::hasColumn('feedback', 'known_bug_ref')) {
                    $table->string('known_bug_ref', 80)->nullable()->after('admin_notes');
                }
                if (!Schema::hasColumn('feedback', 'screenshot_url')) {
                    $table->string('screenshot_url', 255)->nullable()->after('device_info');
                }
            });
        }

        if (Schema::hasTable('player_progress')) {
            Schema::table('player_progress', function (Blueprint $table) {
                if (!Schema::hasColumn('player_progress', 'save_revision')) {
                    $table->unsignedInteger('save_revision')->default(1)->after('save_slot');
                }
            });
        }

        if (Schema::hasTable('buyer_inquiries')) {
            Schema::table('buyer_inquiries', function (Blueprint $table) {
                if (!Schema::hasColumn('buyer_inquiries', 'assigned_admin_id')) {
                    $table->unsignedBigInteger('assigned_admin_id')->nullable()->after('priority');
                }
                if (!Schema::hasColumn('buyer_inquiries', 'last_contacted_at')) {
                    $table->timestamp('last_contacted_at')->nullable()->after('follow_up_notes');
                }
                if (!Schema::hasColumn('buyer_inquiries', 'status_history')) {
                    $table->json('status_history')->nullable()->after('last_contacted_at');
                }
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('telemetry_events');

        if (Schema::hasTable('feedback')) {
            Schema::table('feedback', function (Blueprint $table) {
                foreach (['priority', 'device_info', 'known_bug_ref', 'screenshot_url'] as $col) {
                    if (Schema::hasColumn('feedback', $col)) {
                        $table->dropColumn($col);
                    }
                }
            });
        }

        if (Schema::hasTable('player_progress') && Schema::hasColumn('player_progress', 'save_revision')) {
            Schema::table('player_progress', function (Blueprint $table) {
                $table->dropColumn('save_revision');
            });
        }

        if (Schema::hasTable('buyer_inquiries')) {
            Schema::table('buyer_inquiries', function (Blueprint $table) {
                foreach (['assigned_admin_id', 'last_contacted_at', 'status_history'] as $col) {
                    if (Schema::hasColumn('buyer_inquiries', $col)) {
                        $table->dropColumn($col);
                    }
                }
            });
        }
    }
};
