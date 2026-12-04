<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('languages')) {
            DB::table('languages')->where('code', '!=', 'gu')->update(['is_default' => false]);
            DB::table('languages')->where('code', 'gu')->update([
                'is_default' => true,
                'is_enabled' => true,
                'sort_order' => 1,
                'translation_coverage_note' => 'Primary Default UI & Starter Subtitles/Story Pack (Gujarati)',
            ]);
            DB::table('languages')->where('code', 'en')->update(['sort_order' => 2]);
        }

        if (Schema::hasTable('translation_entries')) {
            DB::table('translation_entries')
                ->where('language_code', 'gu')
                ->whereNotNull('translated_text')
                ->where('translated_text', '!=', '')
                ->update(['status' => 'published', 'reviewed_at' => now()]);
        }

        if (Schema::hasTable('users')) {
            Schema::table('users', function (Blueprint $table) {
                if (Schema::hasColumn('users', 'preferred_locale')) {
                    $table->string('preferred_locale', 16)->default('gu')->change();
                }
                if (Schema::hasColumn('users', 'subtitle_locale')) {
                    $table->string('subtitle_locale', 16)->default('gu')->change();
                }
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('languages')) {
            DB::table('languages')->where('code', '!=', 'en')->update(['is_default' => false]);
            DB::table('languages')->where('code', 'en')->update(['is_default' => true, 'sort_order' => 1]);
            DB::table('languages')->where('code', 'gu')->update(['sort_order' => 2]);
        }

        if (Schema::hasTable('users')) {
            Schema::table('users', function (Blueprint $table) {
                if (Schema::hasColumn('users', 'preferred_locale')) {
                    $table->string('preferred_locale', 16)->default('en')->change();
                }
                if (Schema::hasColumn('users', 'subtitle_locale')) {
                    $table->string('subtitle_locale', 16)->default('en')->change();
                }
            });
        }
    }
};
