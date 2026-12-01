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
                if (!Schema::hasColumn('users', 'chrono_tokens')) {
                    $table->unsignedInteger('chrono_tokens')->default(0)->after('xp');
                }
                if (!Schema::hasColumn('users', 'active_title')) {
                    $table->string('active_title', 80)->nullable()->after('title');
                }
                if (!Schema::hasColumn('users', 'active_frame')) {
                    $table->string('active_frame', 60)->nullable()->after('avatar');
                }
            });
        }

        if (!Schema::hasTable('live_events')) {
            Schema::create('live_events', function (Blueprint $table) {
                $table->id();
                $table->string('name', 120);
                $table->string('slug', 120)->unique();
                $table->text('description');
                $table->string('type', 24)->default('seasonal'); // daily|weekly|seasonal|special|community
                $table->string('status', 24)->default('draft'); // draft|scheduled|active|paused|completed|archived
                $table->timestamp('starts_at')->nullable();
                $table->timestamp('ends_at')->nullable();
                $table->string('reset_period', 20)->default('none'); // none|daily|weekly
                $table->string('theme_color', 24)->default('#00D9FF');
                $table->string('banner_url', 255)->nullable();
                $table->string('icon', 60)->default('sparkles');
                $table->json('rules')->nullable();
                $table->json('modifiers')->nullable();
                $table->unsignedInteger('community_target')->nullable();
                $table->unsignedInteger('community_progress')->default(0);
                $table->unsignedBigInteger('created_by')->nullable();
                $table->timestamps();

                $table->index(['status', 'starts_at', 'ends_at']);
                $table->index('type');
            });
        }

        if (!Schema::hasTable('live_event_challenges')) {
            Schema::create('live_event_challenges', function (Blueprint $table) {
                $table->id();
                $table->foreignId('event_id')->constrained('live_events')->cascadeOnDelete();
                $table->string('title', 140);
                $table->text('description');
                $table->string('category', 24)->default('combat'); // exploration|combat|puzzle|time|collection|story|survival
                $table->string('objective_type', 32)->default('KILL');
                $table->string('difficulty', 16)->default('normal'); // easy|normal|hard|expert
                $table->unsignedInteger('target_count')->default(1);
                $table->unsignedInteger('time_limit_seconds')->nullable();
                $table->unsignedInteger('points_reward')->default(50);
                $table->unsignedInteger('xp_reward')->default(100);
                $table->unsignedInteger('token_reward')->default(25);
                $table->unsignedInteger('display_order')->default(1);
                $table->boolean('is_active')->default(true);
                $table->timestamps();

                $table->index(['event_id', 'is_active']);
                $table->index('objective_type');
            });
        }

        if (!Schema::hasTable('event_rewards')) {
            Schema::create('event_rewards', function (Blueprint $table) {
                $table->id();
                $table->foreignId('event_id')->nullable()->constrained('live_events')->nullOnDelete();
                $table->string('reward_code', 64)->unique();
                $table->string('name', 120);
                $table->text('description');
                $table->string('reward_type', 32)->default('badge'); // xp|achievement|badge|title|cosmetic|profile_frame|collectible|chrono_tokens
                $table->unsignedInteger('xp_amount')->default(0);
                $table->unsignedInteger('token_amount')->default(0);
                $table->unsignedInteger('token_cost')->default(0);
                $table->json('payload')->nullable();
                $table->boolean('is_active')->default(true);
                $table->timestamps();

                $table->index(['event_id', 'is_active']);
            });
        }

        if (!Schema::hasTable('event_participants')) {
            Schema::create('event_participants', function (Blueprint $table) {
                $table->id();
                $table->foreignId('event_id')->constrained('live_events')->cascadeOnDelete();
                $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
                $table->unsignedInteger('event_points')->default(0);
                $table->unsignedInteger('challenges_completed')->default(0);
                $table->unsignedInteger('best_time_seconds')->nullable();
                $table->timestamp('joined_at')->useCurrent();
                $table->timestamp('last_activity_at')->nullable();
                $table->timestamps();

                $table->unique(['event_id', 'user_id']);
                $table->index(['event_id', 'event_points']);
            });
        }

        if (!Schema::hasTable('player_event_progress')) {
            Schema::create('player_event_progress', function (Blueprint $table) {
                $table->id();
                $table->foreignId('challenge_id')->constrained('live_event_challenges')->cascadeOnDelete();
                $table->foreignId('event_id')->constrained('live_events')->cascadeOnDelete();
                $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
                $table->string('period_key', 24)->default('global');
                $table->unsignedInteger('current_progress')->default(0);
                $table->unsignedInteger('target_progress')->default(1);
                $table->timestamp('completed_at')->nullable();
                $table->timestamp('claimed_at')->nullable();
                $table->timestamps();

                $table->unique(['challenge_id', 'user_id', 'period_key'], 'uniq_player_challenge_period');
                $table->index(['event_id', 'user_id']);
            });
        }

        if (!Schema::hasTable('player_event_rewards')) {
            Schema::create('player_event_rewards', function (Blueprint $table) {
                $table->id();
                $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
                $table->foreignId('event_id')->nullable()->constrained('live_events')->nullOnDelete();
                $table->foreignId('reward_id')->constrained('event_rewards')->cascadeOnDelete();
                $table->string('source', 32)->default('challenge_claim'); // challenge_claim|milestone|token_shop
                $table->timestamp('claimed_at')->useCurrent();
                $table->timestamps();

                $table->unique(['user_id', 'reward_id']);
            });
        }

        if (!Schema::hasTable('event_notifications')) {
            Schema::create('event_notifications', function (Blueprint $table) {
                $table->id();
                $table->foreignId('user_id')->nullable()->constrained('users')->cascadeOnDelete();
                $table->foreignId('event_id')->nullable()->constrained('live_events')->cascadeOnDelete();
                $table->string('type', 40)->default('event_started');
                $table->string('title', 140);
                $table->text('message');
                $table->boolean('is_read')->default(false);
                $table->timestamp('created_at')->useCurrent();

                $table->index(['user_id', 'is_read']);
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('event_notifications');
        Schema::dropIfExists('player_event_rewards');
        Schema::dropIfExists('player_event_progress');
        Schema::dropIfExists('event_participants');
        Schema::dropIfExists('event_rewards');
        Schema::dropIfExists('live_event_challenges');
        Schema::dropIfExists('live_events');

        if (Schema::hasTable('users')) {
            Schema::table('users', function (Blueprint $table) {
                foreach (['chrono_tokens', 'active_title', 'active_frame'] as $col) {
                    if (Schema::hasColumn('users', $col)) {
                        $table->dropColumn($col);
                    }
                }
            });
        }
    }
};
