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
        // 1. Side Missions Catalog
        if (!Schema::hasTable('side_missions')) {
            Schema::create('side_missions', function (Blueprint $table) {
                $table->string('id')->primary();
                $table->string('world_id')->index();
                $table->string('title');
                $table->text('description');
                $table->string('type')->default('investigation'); // investigation, artifact_recovery, rescue, anomaly_stabilization, time_echo, puzzle, combat, exploration, lore
                $table->string('npc_source')->nullable();
                $table->json('objectives')->nullable();
                $table->json('prerequisites')->nullable();
                $table->json('story_flags')->nullable();
                $table->integer('xp_reward')->default(150);
                $table->json('rewards')->nullable();
                $table->boolean('is_replayable')->default(false);
                $table->boolean('is_active')->default(true);
                $table->integer('sort_order')->default(0);
                $table->timestamps();
            });
        }

        // 2. Player Side Mission Progress
        if (!Schema::hasTable('player_side_missions')) {
            Schema::create('player_side_missions', function (Blueprint $table) {
                $table->id();
                $table->foreignId('user_id')->constrained()->cascadeOnDelete();
                $table->integer('save_slot')->default(1);
                $table->string('side_mission_id');
                $table->string('status')->default('available'); // locked, available, active, completed, failed, replayable
                $table->integer('current_objective_index')->default(0);
                $table->json('objective_progress')->nullable();
                $table->integer('times_completed')->default(0);
                $table->timestamp('first_completed_at')->nullable();
                $table->timestamp('last_completed_at')->nullable();
                $table->timestamps();

                $table->foreign('side_mission_id')->references('id')->on('side_missions')->cascadeOnDelete();
                $table->unique(['user_id', 'save_slot', 'side_mission_id'], 'user_slot_side_mission_unique');
                $table->index(['user_id', 'save_slot', 'status'], 'user_slot_status_idx');
            });
        }

        // 3. Extend existing Collectibles table if needed
        if (Schema::hasTable('collectibles')) {
            Schema::table('collectibles', function (Blueprint $table) {
                if (!Schema::hasColumn('collectibles', 'rarity')) {
                    $table->string('rarity')->default('common')->after('category');
                }
                if (!Schema::hasColumn('collectibles', 'location_hint')) {
                    $table->string('location_hint')->nullable()->after('story_text');
                }
                if (!Schema::hasColumn('collectibles', 'coordinates')) {
                    $table->json('coordinates')->nullable()->after('location_hint');
                }
                if (!Schema::hasColumn('collectibles', 'xp_reward')) {
                    $table->integer('xp_reward')->default(30)->after('coordinates');
                }
                if (!Schema::hasColumn('collectibles', 'journal_entry_id')) {
                    $table->string('journal_entry_id')->nullable()->after('xp_reward');
                }
            });
        }

        // 4. Player Collectibles Tracking (persists every collected item per slot)
        if (!Schema::hasTable('player_collectibles')) {
            Schema::create('player_collectibles', function (Blueprint $table) {
                $table->id();
                $table->foreignId('user_id')->constrained()->cascadeOnDelete();
                $table->integer('save_slot')->default(1);
                $table->string('collectible_id');
                $table->string('world_id')->index();
                $table->string('category')->default('fragment');
                $table->timestamp('collected_at')->useCurrent();
                $table->timestamps();

                $table->foreign('collectible_id')->references('id')->on('collectibles')->cascadeOnDelete();
                $table->unique(['user_id', 'save_slot', 'collectible_id'], 'user_slot_collectible_unique');
                $table->index(['user_id', 'save_slot', 'world_id'], 'user_slot_world_collectible_idx');
            });
        }

        // 5. Environmental Secrets Catalog
        if (!Schema::hasTable('secrets')) {
            Schema::create('secrets', function (Blueprint $table) {
                $table->string('id')->primary();
                $table->string('world_id')->index();
                $table->string('title');
                $table->text('description');
                $table->string('discovery_type')->default('hidden_chamber'); // hidden_chamber, alternate_path, hidden_switch, environmental_symbol, secret_puzzle, temporal_echo
                $table->string('hint')->nullable();
                $table->json('coordinates')->nullable();
                $table->integer('xp_reward')->default(50);
                $table->json('rewards')->nullable();
                $table->boolean('is_active')->default(true);
                $table->timestamps();
            });
        }

        // 6. Player Discovered Secrets
        if (!Schema::hasTable('player_secrets')) {
            Schema::create('player_secrets', function (Blueprint $table) {
                $table->id();
                $table->foreignId('user_id')->constrained()->cascadeOnDelete();
                $table->integer('save_slot')->default(1);
                $table->string('secret_id');
                $table->string('world_id')->index();
                $table->timestamp('discovered_at')->useCurrent();
                $table->timestamps();

                $table->foreign('secret_id')->references('id')->on('secrets')->cascadeOnDelete();
                $table->unique(['user_id', 'save_slot', 'secret_id'], 'user_slot_secret_unique');
                $table->index(['user_id', 'save_slot', 'world_id'], 'user_slot_world_secret_idx');
            });
        }

        // 7. Challenge Definitions & Player Attempts
        if (!Schema::hasTable('challenge_definitions')) {
            Schema::create('challenge_definitions', function (Blueprint $table) {
                $table->string('id')->primary();
                $table->string('world_id')->index();
                $table->string('challenge_type')->default('time_trial'); // time_trial, perfect_run, explorer_challenge, puzzle_challenge, boss_challenge
                $table->string('title');
                $table->text('description');
                $table->integer('target_metric')->default(60); // seconds, or max damage
                $table->integer('xp_reward')->default(100);
                $table->json('rewards')->nullable();
                $table->boolean('is_active')->default(true);
                $table->timestamps();
            });
        }

        if (!Schema::hasTable('player_challenges')) {
            Schema::create('player_challenges', function (Blueprint $table) {
                $table->id();
                $table->foreignId('user_id')->constrained()->cascadeOnDelete();
                $table->integer('save_slot')->default(1);
                $table->string('challenge_id');
                $table->integer('best_score')->default(0);
                $table->boolean('completed')->default(false);
                $table->timestamp('completed_at')->nullable();
                $table->integer('attempts_count')->default(1);
                $table->timestamps();

                $table->foreign('challenge_id')->references('id')->on('challenge_definitions')->cascadeOnDelete();
                $table->unique(['user_id', 'save_slot', 'challenge_id'], 'user_slot_challenge_unique');
            });
        }

        // 8. New Game+ Profiles
        if (!Schema::hasTable('new_game_plus_profiles')) {
            Schema::create('new_game_plus_profiles', function (Blueprint $table) {
                $table->id();
                $table->foreignId('user_id')->constrained()->cascadeOnDelete();
                $table->integer('source_save_slot')->default(1);
                $table->integer('ng_plus_slot')->default(4); // Separate slot 4 for NG+
                $table->integer('cycle')->default(1); // NG+1, NG+2
                $table->timestamp('unlocked_at')->useCurrent();
                $table->json('carried_cosmetics')->nullable();
                $table->json('carried_titles')->nullable();
                $table->json('carried_achievements')->nullable();
                $table->json('carried_collectibles')->nullable();
                $table->float('difficulty_modifier')->default(1.35);
                $table->string('status')->default('active'); // active, completed, archived
                $table->timestamps();

                $table->unique(['user_id', 'ng_plus_slot'], 'user_ng_plus_slot_unique');
            });
        }

        // 9. Extend PlayerProgress with replay and NG+ telemetry
        if (Schema::hasTable('player_progress')) {
            Schema::table('player_progress', function (Blueprint $table) {
                if (!Schema::hasColumn('player_progress', 'is_ng_plus')) {
                    $table->boolean('is_ng_plus')->default(false)->after('campaign_completed');
                }
                if (!Schema::hasColumn('player_progress', 'ng_plus_cycle')) {
                    $table->integer('ng_plus_cycle')->default(0)->after('is_ng_plus');
                }
                if (!Schema::hasColumn('player_progress', 'replay_mode')) {
                    $table->boolean('replay_mode')->default(false)->after('ng_plus_cycle');
                }
                if (!Schema::hasColumn('player_progress', 'active_replay_mission')) {
                    $table->string('active_replay_mission')->nullable()->after('replay_mode');
                }
                if (!Schema::hasColumn('player_progress', 'side_missions_completed_count')) {
                    $table->integer('side_missions_completed_count')->default(0)->after('active_replay_mission');
                }
                if (!Schema::hasColumn('player_progress', 'collectibles_count')) {
                    $table->integer('collectibles_count')->default(0)->after('side_missions_completed_count');
                }
                if (!Schema::hasColumn('player_progress', 'secrets_count')) {
                    $table->integer('secrets_count')->default(0)->after('collectibles_count');
                }
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (Schema::hasTable('player_progress')) {
            Schema::table('player_progress', function (Blueprint $table) {
                $columns = ['is_ng_plus', 'ng_plus_cycle', 'replay_mode', 'active_replay_mission', 'side_missions_completed_count', 'collectibles_count', 'secrets_count'];
                foreach ($columns as $col) {
                    if (Schema::hasColumn('player_progress', $col)) {
                        $table->dropColumn($col);
                    }
                }
            });
        }

        Schema::dropIfExists('new_game_plus_profiles');
        Schema::dropIfExists('player_challenges');
        Schema::dropIfExists('challenge_definitions');
        Schema::dropIfExists('player_secrets');
        Schema::dropIfExists('secrets');
        Schema::dropIfExists('player_collectibles');
        Schema::dropIfExists('player_side_missions');
        Schema::dropIfExists('side_missions');
    }
};
