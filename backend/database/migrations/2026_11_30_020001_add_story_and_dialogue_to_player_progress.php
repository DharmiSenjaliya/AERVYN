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
        Schema::table('player_progress', function (Blueprint $table) {
            $table->string('active_chapter')->default('PROLOGUE')->nullable()->after('campaign_completed');
            $table->json('story_flags')->nullable()->after('active_chapter');
            $table->json('unlocked_lore')->nullable()->after('story_flags');
            $table->json('dialogue_state')->nullable()->after('unlocked_lore');
            $table->json('character_relationships')->nullable()->after('dialogue_state');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('player_progress', function (Blueprint $table) {
            $table->dropColumn([
                'active_chapter',
                'story_flags',
                'unlocked_lore',
                'dialogue_state',
                'character_relationships',
            ]);
        });
    }
};
