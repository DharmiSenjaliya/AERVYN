<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // 1. Add save_slot support to player_progress table
        Schema::table('player_progress', function (Blueprint $table) {
            if (!Schema::hasColumn('player_progress', 'save_slot')) {
                $table->unsignedTinyInteger('save_slot')->default(1)->after('user_id');
                $table->index(['user_id', 'save_slot'], 'idx_player_progress_user_slot');
            }
        });

        // 2. Enhance game_sessions table with telemetry, checkpoint, and crash recovery
        Schema::table('game_sessions', function (Blueprint $table) {
            if (!Schema::hasColumn('game_sessions', 'save_slot')) {
                $table->unsignedTinyInteger('save_slot')->default(1)->after('world_id');
            }
            if (!Schema::hasColumn('game_sessions', 'current_checkpoint')) {
                $table->string('current_checkpoint')->nullable()->after('world_id');
            }
            if (!Schema::hasColumn('game_sessions', 'last_active_at')) {
                $table->timestamp('last_active_at')->nullable()->after('ended_at');
            }
            if (!Schema::hasColumn('game_sessions', 'session_token')) {
                $table->string('session_token', 64)->nullable()->after('id');
            }
            if (!Schema::hasColumn('game_sessions', 'device_info')) {
                $table->json('device_info')->nullable()->after('completed');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('player_progress', function (Blueprint $table) {
            if (Schema::hasColumn('player_progress', 'save_slot')) {
                $table->dropIndex('idx_player_progress_user_slot');
                $table->dropColumn('save_slot');
            }
        });

        Schema::table('game_sessions', function (Blueprint $table) {
            $cols = [];
            foreach (['save_slot', 'current_checkpoint', 'last_active_at', 'session_token', 'device_info'] as $col) {
                if (Schema::hasColumn('game_sessions', $col)) {
                    $cols[] = $col;
                }
            }
            if (!empty($cols)) {
                $table->dropColumn($cols);
            }
        });
    }
};
