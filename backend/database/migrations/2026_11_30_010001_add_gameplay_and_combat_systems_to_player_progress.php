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
            if (!Schema::hasColumn('player_progress', 'unlocked_abilities')) {
                $table->json('unlocked_abilities')->nullable()->after('story_journal');
            }
            if (!Schema::hasColumn('player_progress', 'combat_stats')) {
                $table->json('combat_stats')->nullable()->after('unlocked_abilities');
            }
            if (!Schema::hasColumn('player_progress', 'puzzle_states')) {
                $table->json('puzzle_states')->nullable()->after('combat_stats');
            }
            if (!Schema::hasColumn('player_progress', 'defeated_encounters')) {
                $table->json('defeated_encounters')->nullable()->after('puzzle_states');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('player_progress', function (Blueprint $table) {
            $cols = [];
            foreach (['unlocked_abilities', 'combat_stats', 'puzzle_states', 'defeated_encounters'] as $col) {
                if (Schema::hasColumn('player_progress', $col)) {
                    $cols[] = $col;
                }
            }
            if (!empty($cols)) {
                $table->dropColumn($cols);
            }
        });
    }
};
