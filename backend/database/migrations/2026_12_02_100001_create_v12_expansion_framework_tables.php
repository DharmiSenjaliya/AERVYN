<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasTable('content_modules')) {
            Schema::create('content_modules', function (Blueprint $table) {
                $table->id();
                $table->string('module_key', 80)->unique();
                $table->string('title', 160);
                $table->string('version', 32)->default('1.2.0');
                $table->text('description')->nullable();
                $table->string('story_category', 64)->default('expansion');
                $table->string('content_type', 48)->default('story_expansion');
                $table->string('status', 32)->default('draft')->index();
                $table->string('access_model', 40)->default('free')->index();
                $table->string('required_game_version', 32)->default('1.1.2');
                $table->json('prerequisites')->nullable();
                $table->json('media_refs')->nullable();
                $table->json('world_refs')->nullable();
                $table->json('mission_refs')->nullable();
                $table->json('character_refs')->nullable();
                $table->json('reward_refs')->nullable();
                $table->string('feature_flag_key', 64)->nullable();
                $table->boolean('announcement_enabled')->default(false);
                $table->string('announcement_title', 160)->nullable();
                $table->text('announcement_body')->nullable();
                $table->timestamp('publish_at')->nullable();
                $table->timestamp('unpublish_at')->nullable();
                $table->timestamp('published_at')->nullable();
                $table->json('localization_keys')->nullable();
                $table->json('metadata')->nullable();
                $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
                $table->timestamps();

                $table->index(['status', 'publish_at'], 'cm_status_pub_idx');
            });
        }

        if (!Schema::hasTable('content_module_versions')) {
            Schema::create('content_module_versions', function (Blueprint $table) {
                $table->id();
                $table->foreignId('module_id')->constrained('content_modules')->cascadeOnDelete();
                $table->string('version', 32);
                $table->string('change_summary', 255);
                $table->string('status_at_snapshot', 32)->default('draft');
                $table->json('snapshot_payload');
                $table->boolean('is_current')->default(false);
                $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
                $table->timestamp('published_at')->nullable();
                $table->timestamps();

                $table->index(['module_id', 'is_current'], 'cmv_mod_current_idx');
            });
        }

        if (!Schema::hasTable('expansion_worlds')) {
            Schema::create('expansion_worlds', function (Blueprint $table) {
                $table->id();
                $table->string('world_key', 80)->unique();
                $table->foreignId('module_id')->constrained('content_modules')->cascadeOnDelete();
                $table->string('name', 160);
                $table->text('description')->nullable();
                $table->string('timeline_label', 120)->nullable();
                $table->string('environment_type', 80)->nullable();
                $table->json('lighting_profile')->nullable();
                $table->json('weather_profile')->nullable();
                $table->json('music_profile')->nullable();
                $table->json('ambient_audio_profile')->nullable();
                $table->json('unlock_requirements')->nullable();
                $table->json('completion_requirements')->nullable();
                $table->string('story_flag_prefix', 64)->nullable();
                $table->string('status', 32)->default('draft')->index();
                $table->unsignedInteger('display_order')->default(100);
                $table->json('metadata')->nullable();
                $table->timestamps();

                $table->index(['module_id', 'status'], 'ew_mod_status_idx');
            });
        }

        if (!Schema::hasTable('expansion_chapters')) {
            Schema::create('expansion_chapters', function (Blueprint $table) {
                $table->id();
                $table->string('chapter_key', 80)->unique();
                $table->foreignId('module_id')->constrained('content_modules')->cascadeOnDelete();
                $table->foreignId('world_id')->nullable()->constrained('expansion_worlds')->nullOnDelete();
                $table->unsignedInteger('chapter_number')->default(1);
                $table->string('title', 160);
                $table->text('synopsis')->nullable();
                $table->json('required_flags')->nullable();
                $table->json('completion_flags')->nullable();
                $table->string('status', 32)->default('draft')->index();
                $table->json('localization_keys')->nullable();
                $table->json('metadata')->nullable();
                $table->timestamps();

                $table->index(['module_id', 'chapter_number'], 'ec_mod_num_idx');
            });
        }

        if (!Schema::hasTable('expansion_missions')) {
            Schema::create('expansion_missions', function (Blueprint $table) {
                $table->id();
                $table->string('mission_key', 80)->unique();
                $table->foreignId('module_id')->constrained('content_modules')->cascadeOnDelete();
                $table->foreignId('world_id')->nullable()->constrained('expansion_worlds')->nullOnDelete();
                $table->foreignId('chapter_id')->nullable()->constrained('expansion_chapters')->nullOnDelete();
                $table->string('mission_type', 32)->default('main'); // main, side, optional
                $table->string('title', 160);
                $table->text('description')->nullable();
                $table->json('objectives')->nullable();
                $table->json('required_flags')->nullable();
                $table->json('grant_flags_on_complete')->nullable();
                $table->json('reward_payload')->nullable();
                $table->unsignedInteger('xp_reward')->default(0);
                $table->boolean('is_replayable')->default(true);
                $table->string('status', 32)->default('draft')->index();
                $table->unsignedInteger('sort_order')->default(1);
                $table->json('localization_keys')->nullable();
                $table->timestamps();

                $table->index(['module_id', 'mission_type', 'status'], 'em_mod_type_status_idx');
            });
        }

        if (!Schema::hasTable('expansion_entities')) {
            Schema::create('expansion_entities', function (Blueprint $table) {
                $table->id();
                $table->foreignId('module_id')->constrained('content_modules')->cascadeOnDelete();
                $table->foreignId('world_id')->nullable()->constrained('expansion_worlds')->nullOnDelete();
                $table->string('entity_type', 40); // npc, dialogue, cutscene, enemy, boss, puzzle, collectible, achievement, reward, localization_bundle
                $table->string('entity_key', 80);
                $table->string('title', 160);
                $table->text('description')->nullable();
                $table->json('config_payload')->nullable();
                $table->json('voice_ready_refs')->nullable();
                $table->json('localization_keys')->nullable();
                $table->string('status', 32)->default('draft')->index();
                $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
                $table->timestamps();

                $table->unique(['entity_type', 'entity_key'], 'ee_type_key_uq');
                $table->index(['module_id', 'entity_type', 'status'], 'ee_mod_type_status_idx');
            });
        }

        if (!Schema::hasTable('player_content_entitlements')) {
            Schema::create('player_content_entitlements', function (Blueprint $table) {
                $table->id();
                $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
                $table->foreignId('module_id')->constrained('content_modules')->cascadeOnDelete();
                $table->string('entitlement_type', 40)->default('free');
                $table->string('source', 80)->default('admin_grant');
                $table->string('status', 32)->default('active')->index();
                $table->timestamp('granted_at')->useCurrent();
                $table->timestamp('expires_at')->nullable();
                $table->foreignId('granted_by')->nullable()->constrained('users')->nullOnDelete();
                $table->json('metadata')->nullable();
                $table->timestamps();

                $table->unique(['user_id', 'module_id'], 'pce_user_mod_uq');
            });
        }

        if (!Schema::hasTable('player_expansion_states')) {
            Schema::create('player_expansion_states', function (Blueprint $table) {
                $table->id();
                $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
                $table->unsignedTinyInteger('save_slot')->default(1);
                $table->foreignId('module_id')->constrained('content_modules')->cascadeOnDelete();
                $table->foreignId('world_id')->nullable()->constrained('expansion_worlds')->nullOnDelete();
                $table->string('schema_version', 32)->default('1.2.0');
                $table->boolean('is_preview_state')->default(false);
                $table->json('mission_states')->nullable();
                $table->json('story_flags')->nullable();
                $table->json('puzzle_states')->nullable();
                $table->json('discovered_collectibles')->nullable();
                $table->json('unlocked_achievements')->nullable();
                $table->json('boss_attempts')->nullable();
                $table->unsignedInteger('expansion_xp')->default(0);
                $table->timestamps();

                $table->unique(['user_id', 'save_slot', 'module_id', 'is_preview_state'], 'pes_user_slot_mod_prev_uq');
                $table->index(['module_id', 'is_preview_state'], 'pes_mod_prev_idx');
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('player_expansion_states');
        Schema::dropIfExists('player_content_entitlements');
        Schema::dropIfExists('expansion_entities');
        Schema::dropIfExists('expansion_missions');
        Schema::dropIfExists('expansion_chapters');
        Schema::dropIfExists('expansion_worlds');
        Schema::dropIfExists('content_module_versions');
        Schema::dropIfExists('content_modules');
    }
};
