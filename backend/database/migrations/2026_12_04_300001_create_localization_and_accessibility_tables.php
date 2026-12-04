<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasTable('languages')) {
            Schema::create('languages', function (Blueprint $table) {
                $table->id();
                $table->string('code', 16)->unique();
                $table->string('name', 80);
                $table->string('native_name', 80);
                $table->string('direction', 8)->default('ltr');
                $table->boolean('is_enabled')->default(true);
                $table->boolean('is_default')->default(false);
                $table->string('fallback_code', 16)->default('en');
                $table->string('translation_coverage_note', 255)->nullable();
                $table->unsignedInteger('sort_order')->default(0);
                $table->timestamps();
            });
        }

        if (!Schema::hasTable('translation_entries')) {
            Schema::create('translation_entries', function (Blueprint $table) {
                $table->id();
                $table->string('language_code', 16)->index();
                $table->string('namespace', 64)->index();
                $table->string('translation_key', 160)->index();
                $table->text('source_text');
                $table->text('translated_text')->nullable();
                $table->string('status', 32)->default('draft')->index();
                $table->foreignId('reviewer_id')->nullable()->constrained('users')->nullOnDelete();
                $table->timestamp('reviewed_at')->nullable();
                $table->foreignId('updated_by')->nullable()->constrained('users')->nullOnDelete();
                $table->timestamps();

                $table->unique(['language_code', 'translation_key'], 'translation_entries_lang_key_unique');
            });
        }

        Schema::table('users', function (Blueprint $table) {
            if (!Schema::hasColumn('users', 'preferred_locale')) {
                $table->string('preferred_locale', 16)->default('en')->after('bio');
            }
            if (!Schema::hasColumn('users', 'subtitle_locale')) {
                $table->string('subtitle_locale', 16)->default('en')->after('preferred_locale');
            }
            if (!Schema::hasColumn('users', 'accessibility_preferences')) {
                $table->json('accessibility_preferences')->nullable()->after('subtitle_locale');
            }
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            foreach (['accessibility_preferences', 'subtitle_locale', 'preferred_locale'] as $col) {
                if (Schema::hasColumn('users', $col)) {
                    $table->dropColumn($col);
                }
            }
        });

        Schema::dropIfExists('translation_entries');
        Schema::dropIfExists('languages');
    }
};
