<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Language extends Model
{
    protected $fillable = [
        'code',
        'name',
        'native_name',
        'direction',
        'is_enabled',
        'is_default',
        'fallback_code',
        'translation_coverage_note',
        'sort_order',
    ];

    protected function casts(): array
    {
        return [
            'is_enabled' => 'boolean',
            'is_default' => 'boolean',
            'sort_order' => 'integer',
        ];
    }

    public static function defaultDefinitions(): array
    {
        return [
            [
                'code' => 'gu',
                'name' => 'Gujarati',
                'native_name' => 'ગુજરાતી',
                'direction' => 'ltr',
                'is_enabled' => true,
                'is_default' => true,
                'fallback_code' => 'en',
                'translation_coverage_note' => 'Primary Default Language (ગુજરાતી)',
                'sort_order' => 1,
            ],
            [
                'code' => 'en',
                'name' => 'English',
                'native_name' => 'English',
                'direction' => 'ltr',
                'is_enabled' => true,
                'is_default' => false,
                'fallback_code' => 'en',
                'translation_coverage_note' => '100% Reference & Fallback Language',
                'sort_order' => 2,
            ],
            [
                'code' => 'hi',
                'name' => 'Hindi',
                'native_name' => 'हिन्दी',
                'direction' => 'ltr',
                'is_enabled' => true,
                'is_default' => false,
                'fallback_code' => 'en',
                'translation_coverage_note' => 'Starter UI & Subtitles Pack (Pending Human Review)',
                'sort_order' => 3,
            ],
            [
                'code' => 'es',
                'name' => 'Spanish',
                'native_name' => 'Español',
                'direction' => 'ltr',
                'is_enabled' => true,
                'is_default' => false,
                'fallback_code' => 'en',
                'translation_coverage_note' => 'Starter UI & Subtitles Pack (Pending Human Review)',
                'sort_order' => 4,
            ],
            [
                'code' => 'fr',
                'name' => 'French',
                'native_name' => 'Français',
                'direction' => 'ltr',
                'is_enabled' => true,
                'is_default' => false,
                'fallback_code' => 'en',
                'translation_coverage_note' => 'Starter UI & Subtitles Pack (Pending Human Review)',
                'sort_order' => 5,
            ],
            [
                'code' => 'de',
                'name' => 'German',
                'native_name' => 'Deutsch',
                'direction' => 'ltr',
                'is_enabled' => true,
                'is_default' => false,
                'fallback_code' => 'en',
                'translation_coverage_note' => 'Starter UI & Subtitles Pack (Pending Human Review)',
                'sort_order' => 6,
            ],
            [
                'code' => 'ja',
                'name' => 'Japanese',
                'native_name' => '日本語',
                'direction' => 'ltr',
                'is_enabled' => true,
                'is_default' => false,
                'fallback_code' => 'en',
                'translation_coverage_note' => 'Starter UI & Subtitles Pack (Pending Human Review)',
                'sort_order' => 7,
            ],
            [
                'code' => 'pt',
                'name' => 'Portuguese',
                'native_name' => 'Português',
                'direction' => 'ltr',
                'is_enabled' => true,
                'is_default' => false,
                'fallback_code' => 'en',
                'translation_coverage_note' => 'Starter UI & Subtitles Pack (Pending Human Review)',
                'sort_order' => 8,
            ],
            [
                'code' => 'ar',
                'name' => 'Arabic (RTL Preview)',
                'native_name' => 'العربية',
                'direction' => 'rtl',
                'is_enabled' => true,
                'is_default' => false,
                'fallback_code' => 'en',
                'translation_coverage_note' => 'RTL Layout & Core UI Starter (Pending Human Review)',
                'sort_order' => 9,
            ],
        ];
    }

    public static function ensureDefaults(): void
    {
        if (self::count() === 0) {
            foreach (self::defaultDefinitions() as $def) {
                self::firstOrCreate(['code' => $def['code']], $def);
            }
            return;
        }

        // Ensure English fallback & Gujarati default entries always exist
        $guDef = self::defaultDefinitions()[0];
        $enDef = self::defaultDefinitions()[1];
        self::firstOrCreate(['code' => 'gu'], $guDef);
        self::firstOrCreate(['code' => 'en'], $enDef);

        // Guarantee at least one enabled default language (preferring Gujarati)
        if (!self::where('is_default', true)->where('is_enabled', true)->exists()) {
            self::where('code', 'gu')->update(['is_enabled' => true, 'is_default' => true]);
        }
    }

    public static function getDefaultCode(): string
    {
        self::ensureDefaults();
        return self::where('is_default', true)->where('is_enabled', true)->value('code') ?? 'gu';
    }
}
