<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('live_events')) {
            Schema::table('live_events', function (Blueprint $table) {
                if (!Schema::hasColumn('live_events', 'visibility')) {
                    $table->string('visibility', 24)->default('public')->after('status');
                }
                if (!Schema::hasColumn('live_events', 'priority')) {
                    $table->unsignedInteger('priority')->default(10)->after('visibility');
                }
                if (!Schema::hasColumn('live_events', 'replay_policy')) {
                    $table->string('replay_policy', 24)->default('seasonal')->after('reset_period');
                }
                if (!Schema::hasColumn('live_events', 'daily_xp_cap')) {
                    $table->unsignedInteger('daily_xp_cap')->nullable()->after('replay_policy');
                }
                if (!Schema::hasColumn('live_events', 'weekly_xp_cap')) {
                    $table->unsignedInteger('weekly_xp_cap')->nullable()->after('daily_xp_cap');
                }
                if (!Schema::hasColumn('live_events', 'event_xp_cap')) {
                    $table->unsignedInteger('event_xp_cap')->nullable()->after('weekly_xp_cap');
                }
                if (!Schema::hasColumn('live_events', 'min_player_level')) {
                    $table->unsignedInteger('min_player_level')->default(1)->after('event_xp_cap');
                }
                if (!Schema::hasColumn('live_events', 'required_world_id')) {
                    $table->string('required_world_id', 32)->nullable()->after('min_player_level');
                }
                if (!Schema::hasColumn('live_events', 'updated_by')) {
                    $table->unsignedBigInteger('updated_by')->nullable()->after('created_by');
                }
            });
        }

        if (Schema::hasTable('live_event_challenges')) {
            Schema::table('live_event_challenges', function (Blueprint $table) {
                if (!Schema::hasColumn('live_event_challenges', 'replay_policy')) {
                    $table->string('replay_policy', 24)->default('one_time')->after('difficulty');
                }
                if (!Schema::hasColumn('live_event_challenges', 'cooldown_minutes')) {
                    $table->unsignedInteger('cooldown_minutes')->default(0)->after('replay_policy');
                }
                if (!Schema::hasColumn('live_event_challenges', 'max_completions')) {
                    $table->unsignedInteger('max_completions')->default(1)->after('cooldown_minutes');
                }
                if (!Schema::hasColumn('live_event_challenges', 'challenge_xp_cap')) {
                    $table->unsignedInteger('challenge_xp_cap')->nullable()->after('xp_reward');
                }
            });
        }

        if (!Schema::hasTable('live_event_templates')) {
            Schema::create('live_event_templates', function (Blueprint $table) {
                $table->id();
                $table->string('name', 120);
                $table->string('slug', 120)->unique();
                $table->string('category', 32); // exploration|combat|puzzle|time_trial|collection|survival|ability|story
                $table->text('description');
                $table->string('default_event_type', 24)->default('special');
                $table->json('default_challenges')->nullable();
                $table->json('default_modifiers')->nullable();
                $table->boolean('is_active')->default(true);
                $table->unsignedBigInteger('created_by')->nullable();
                $table->timestamps();
            });
        }

        if (!Schema::hasTable('live_seasons')) {
            Schema::create('live_seasons', function (Blueprint $table) {
                $table->id();
                $table->string('name', 120);
                $table->string('slug', 120)->unique();
                $table->text('description');
                $table->string('banner_url', 255)->nullable();
                $table->timestamp('starts_at')->nullable();
                $table->timestamp('ends_at')->nullable();
                $table->string('status', 24)->default('active')->index(); // draft|scheduled|active|completed|archived
                $table->unsignedInteger('max_level')->default(30);
                $table->unsignedInteger('xp_per_level')->default(250);
                $table->json('featured_achievements')->nullable();
                $table->boolean('is_immutable')->default(false);
                $table->timestamps();
            });
        }

        if (!Schema::hasTable('live_season_levels')) {
            Schema::create('live_season_levels', function (Blueprint $table) {
                $table->id();
                $table->foreignId('season_id')->constrained('live_seasons')->cascadeOnDelete();
                $table->unsignedInteger('level');
                $table->unsignedInteger('xp_required');
                $table->foreignId('reward_id')->nullable()->constrained('event_rewards')->nullOnDelete();
                $table->string('reward_name', 120);
                $table->string('reward_type', 32)->default('chrono_tokens');
                $table->unsignedInteger('token_amount')->default(0);
                $table->unsignedInteger('xp_bonus')->default(0);
                $table->json('payload')->nullable();
                $table->timestamps();

                $table->unique(['season_id', 'level']);
            });
        }

        if (!Schema::hasTable('player_season_progress')) {
            Schema::create('player_season_progress', function (Blueprint $table) {
                $table->id();
                $table->foreignId('season_id')->constrained('live_seasons')->cascadeOnDelete();
                $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
                $table->unsignedInteger('event_xp')->default(0);
                $table->unsignedInteger('current_level')->default(1);
                $table->json('claimed_levels')->nullable();
                $table->timestamp('last_xp_at')->nullable();
                $table->timestamps();

                $table->unique(['season_id', 'user_id']);
            });
        }

        if (!Schema::hasTable('live_event_shop_items')) {
            Schema::create('live_event_shop_items', function (Blueprint $table) {
                $table->id();
                $table->foreignId('event_id')->nullable()->constrained('live_events')->nullOnDelete();
                $table->foreignId('reward_id')->nullable()->constrained('event_rewards')->nullOnDelete();
                $table->string('item_code', 64)->unique();
                $table->string('name', 120);
                $table->text('description');
                $table->string('category', 32)->default('cosmetics'); // cosmetics|titles|badges|collectibles|profile|special
                $table->string('reward_type', 32)->default('cosmetic');
                $table->unsignedInteger('token_cost');
                $table->unsignedInteger('max_quantity')->nullable();
                $table->unsignedInteger('purchased_count')->default(0);
                $table->boolean('is_published')->default(true);
                $table->boolean('is_active')->default(true);
                $table->json('payload')->nullable();
                $table->timestamp('starts_at')->nullable();
                $table->timestamp('ends_at')->nullable();
                $table->timestamps();

                $table->index(['is_published', 'is_active', 'category']);
            });
        }

        if (!Schema::hasTable('live_event_currency_transactions')) {
            Schema::create('live_event_currency_transactions', function (Blueprint $table) {
                $table->id();
                $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
                $table->foreignId('event_id')->nullable()->constrained('live_events')->nullOnDelete();
                $table->integer('amount');
                $table->unsignedInteger('balance_after');
                $table->string('transaction_type', 24)->index(); // EARN|SPEND|ADJUSTMENT|REFUND|EXPIRATION
                $table->string('source', 64);
                $table->string('reference_id', 80)->nullable();
                $table->timestamp('created_at')->useCurrent();

                $table->index(['user_id', 'created_at']);
            });
        }

        if (!Schema::hasTable('live_event_audit_logs')) {
            Schema::create('live_event_audit_logs', function (Blueprint $table) {
                $table->id();
                $table->foreignId('actor_id')->nullable()->constrained('users')->nullOnDelete();
                $table->string('actor_name', 100)->default('System');
                $table->string('action', 48)->index();
                $table->string('target_type', 48);
                $table->string('target_id', 64)->nullable();
                $table->json('before_state')->nullable();
                $table->json('after_state')->nullable();
                $table->string('ip_address', 45)->nullable();
                $table->timestamp('created_at')->useCurrent();

                $table->index(['action', 'created_at']);
            });
        }

        if (!Schema::hasTable('live_event_notification_preferences')) {
            Schema::create('live_event_notification_preferences', function (Blueprint $table) {
                $table->id();
                $table->foreignId('user_id')->unique()->constrained('users')->cascadeOnDelete();
                $table->boolean('event_notifications')->default(true);
                $table->boolean('challenge_notifications')->default(true);
                $table->boolean('reward_notifications')->default(true);
                $table->boolean('event_ending_notifications')->default(true);
                $table->timestamps();
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('live_event_notification_preferences');
        Schema::dropIfExists('live_event_audit_logs');
        Schema::dropIfExists('live_event_currency_transactions');
        Schema::dropIfExists('live_event_shop_items');
        Schema::dropIfExists('player_season_progress');
        Schema::dropIfExists('live_season_levels');
        Schema::dropIfExists('live_seasons');
        Schema::dropIfExists('live_event_templates');

        if (Schema::hasTable('live_event_challenges')) {
            Schema::table('live_event_challenges', function (Blueprint $table) {
                foreach (['replay_policy', 'cooldown_minutes', 'max_completions', 'challenge_xp_cap'] as $col) {
                    if (Schema::hasColumn('live_event_challenges', $col)) {
                        $table->dropColumn($col);
                    }
                }
            });
        }

        if (Schema::hasTable('live_events')) {
            Schema::table('live_events', function (Blueprint $table) {
                foreach ([
                    'visibility', 'priority', 'replay_policy', 'daily_xp_cap',
                    'weekly_xp_cap', 'event_xp_cap', 'min_player_level',
                    'required_world_id', 'updated_by'
                ] as $col) {
                    if (Schema::hasColumn('live_events', $col)) {
                        $table->dropColumn($col);
                    }
                }
            });
        }
    }
};
