<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        $addIndexIfMissing = function (string $table, array $columns, string $indexName) {
            if (!Schema::hasTable($table)) {
                return;
            }
            $existing = collect(DB::select("SHOW INDEX FROM {$table}"))->pluck('Key_name')->all();
            if (!in_array($indexName, $existing, true)) {
                Schema::table($table, function (Blueprint $blueprint) use ($columns, $indexName) {
                    $blueprint->index($columns, $indexName);
                });
            }
        };

        $addIndexIfMissing('player_progress', ['user_id', 'save_slot', 'world_id'], 'pp_user_slot_world_idx');
        $addIndexIfMissing('player_progress', ['world_id', 'is_completed'], 'pp_world_comp_idx');
        $addIndexIfMissing('game_sessions', ['user_id', 'started_at'], 'gs_user_started_idx');
        $addIndexIfMissing('game_sessions', ['world_id', 'completed'], 'gs_world_completed_idx');
        $addIndexIfMissing('users', ['role', 'is_active', 'xp'], 'users_role_active_xp_idx');
        $addIndexIfMissing('live_events', ['status', 'starts_at', 'ends_at'], 'le_status_window_idx');
        $addIndexIfMissing('event_participants', ['event_id', 'event_points'], 'ep_event_pts_idx');
    }

    public function down(): void
    {
        $dropIndexIfExists = function (string $table, string $indexName) {
            if (!Schema::hasTable($table)) {
                return;
            }
            $existing = collect(DB::select("SHOW INDEX FROM {$table}"))->pluck('Key_name')->all();
            if (in_array($indexName, $existing, true)) {
                Schema::table($table, function (Blueprint $blueprint) use ($indexName) {
                    $blueprint->dropIndex($indexName);
                });
            }
        };

        $dropIndexIfExists('event_participants', 'ep_event_pts_idx');
        $dropIndexIfExists('live_events', 'le_status_window_idx');
        $dropIndexIfExists('users', 'users_role_active_xp_idx');
        $dropIndexIfExists('game_sessions', 'gs_world_completed_idx');
        $dropIndexIfExists('game_sessions', 'gs_user_started_idx');
        $dropIndexIfExists('player_progress', 'pp_world_comp_idx');
        $dropIndexIfExists('player_progress', 'pp_user_slot_world_idx');
    }
};
