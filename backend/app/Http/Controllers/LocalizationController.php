<?php

namespace App\Http\Controllers;

use App\Models\Language;
use App\Models\TranslationEntry;
use Illuminate\Http\Request;

class LocalizationController extends Controller
{
    public static function defaultAccessibilityPreferences(): array
    {
        return [
            'textScale' => 1.0,
            'highContrast' => false,
            'reducedMotion' => false,
            'cameraShake' => true,
            'screenEffectsIntensity' => 'full',
            'subtitles' => true,
            'subtitleSize' => 'medium',
            'subtitleBackground' => 'subtle',
            'subtitleDurationMin' => 2.5,
            'subtitleShowSpeaker' => true,
            'mouseSensitivity' => 1.0,
            'mobileSensitivity' => 1.0,
            'invertY' => false,
            'toggleSprint' => false,
            'toggleBlock' => false,
            'masterVolume' => 80,
            'musicVolume' => 60,
            'sfxVolume' => 80,
            'ambienceVolume' => 70,
            'voiceVolume' => 85,
            'uiVolume' => 75,
            'keybindings' => [
                'forward' => 'w',
                'backward' => 's',
                'left' => 'a',
                'right' => 'd',
                'jump' => ' ',
                'sprint' => 'Shift',
                'interact' => 'e',
                'attack' => 'f',
                'dodge' => 'q',
                'inventory' => 'i',
                'journal' => 'j',
            ],
        ];
    }

    /**
     * Public localization configuration: enabled languages, default locale, and honest DB catalog coverage metrics.
     */
    public function config()
    {
        Language::ensureDefaults();
        TranslationEntry::ensureStarterCatalog();

        $enabledLanguages = Language::where('is_enabled', true)
            ->orderBy('sort_order')
            ->get();

        $defaultCode = Language::getDefaultCode();
        $sourceKeyCount = max(1, TranslationEntry::where('language_code', 'en')->count());

        $groupedCounts = TranslationEntry::selectRaw('language_code, status, COUNT(*) as total')
            ->whereNotNull('translated_text')
            ->where('translated_text', '!=', '')
            ->groupBy('language_code', 'status')
            ->get()
            ->groupBy('language_code');

        $languages = $enabledLanguages->map(function (Language $lang) use ($sourceKeyCount, $groupedCounts) {
            $rows = $groupedCounts->get($lang->code, collect());
            $byStatus = $rows->pluck('total', 'status')->toArray();
            $published = (int) ($byStatus['published'] ?? 0);
            $approved = (int) ($byStatus['approved'] ?? 0);
            $pending = (int) ($byStatus['pending_review'] ?? 0);
            $draft = (int) ($byStatus['draft'] ?? 0);
            $totalTranslated = $published + $approved + $pending + $draft;

            return [
                'code' => $lang->code,
                'name' => $lang->name,
                'native_name' => $lang->native_name,
                'direction' => $lang->direction,
                'is_default' => (bool) $lang->is_default,
                'fallback_code' => $lang->fallback_code,
                'translation_coverage_note' => $lang->translation_coverage_note,
                'catalog_stats' => [
                    'source_keys' => $sourceKeyCount,
                    'translated_keys' => $totalTranslated,
                    'published_keys' => $published + $approved,
                    'pending_review_keys' => $pending,
                    'draft_keys' => $draft,
                    'completeness_percent' => round(min(100, ($totalTranslated / $sourceKeyCount) * 100), 1),
                    'verified_percent' => round(min(100, (($published + $approved) / $sourceKeyCount) * 100), 1),
                ],
            ];
        })->values();

        return response()->json([
            'status' => 'success',
            'data' => [
                'default_language' => $defaultCode,
                'fallback_language' => 'en',
                'languages' => $languages,
            ],
        ]);
    }

    /**
     * Public translation override bundle for a given language code with clean English fallback metadata.
     */
    public function bundle(string $code)
    {
        Language::ensureDefaults();
        TranslationEntry::ensureStarterCatalog();

        $requestedCode = strtolower(trim($code));
        $lang = Language::where('code', $requestedCode)->where('is_enabled', true)->first();
        $fallbackUsed = false;

        if (!$lang) {
            $fallbackUsed = true;
            $defaultCode = Language::getDefaultCode();
            $lang = Language::where('code', $defaultCode)->first()
                ?? Language::where('code', 'en')->first();
        }

        $activeCode = $lang?->code ?? Language::getDefaultCode();

        // Public clients receive published and approved server overrides; unapproved drafts stay in admin review queue.
        $entries = TranslationEntry::where('language_code', $activeCode)
            ->whereIn('status', ['published', 'approved'])
            ->whereNotNull('translated_text')
            ->where('translated_text', '!=', '')
            ->get(['translation_key', 'namespace', 'translated_text', 'status']);

        $overrides = [];
        foreach ($entries as $entry) {
            $overrides[$entry->translation_key] = $entry->translated_text;
        }

        return response()->json([
            'status' => 'success',
            'data' => [
                'requested_code' => $requestedCode,
                'active_code' => $activeCode,
                'fallback_used' => $fallbackUsed,
                'fallback_code' => $lang?->fallback_code ?? 'en',
                'direction' => $lang?->direction ?? 'ltr',
                'native_name' => $lang?->native_name ?? 'English',
                'overrides' => $overrides,
                'override_count' => count($overrides),
            ],
        ]);
    }

    /**
     * Authenticated player's persisted language + accessibility preferences.
     */
    public function getPreferences(Request $request)
    {
        Language::ensureDefaults();
        $user = $request->user();

        $defaultCode = Language::getDefaultCode();
        $enabledCodes = Language::where('is_enabled', true)->pluck('code')->toArray();

        $uiLocale = in_array($user->preferred_locale, $enabledCodes, true)
            ? $user->preferred_locale
            : $defaultCode;
        $subtitleLocale = in_array($user->subtitle_locale, $enabledCodes, true)
            ? $user->subtitle_locale
            : $uiLocale;

        $defaults = self::defaultAccessibilityPreferences();
        $stored = is_array($user->accessibility_preferences) ? $user->accessibility_preferences : [];
        $merged = array_merge($defaults, $stored);
        $merged['keybindings'] = array_merge(
            $defaults['keybindings'],
            is_array($stored['keybindings'] ?? null) ? $stored['keybindings'] : []
        );

        return response()->json([
            'status' => 'success',
            'data' => [
                'preferred_locale' => $uiLocale,
                'subtitle_locale' => $subtitleLocale,
                'accessibility_preferences' => $merged,
            ],
        ]);
    }

    /**
     * Persist authenticated player's language + accessibility preferences.
     */
    public function updatePreferences(Request $request)
    {
        Language::ensureDefaults();
        $user = $request->user();
        $enabledCodes = Language::where('is_enabled', true)->pluck('code')->toArray();

        $validated = $request->validate([
            'preferred_locale' => ['sometimes', 'string', 'max:16'],
            'subtitle_locale' => ['sometimes', 'string', 'max:16'],
            'accessibility_preferences' => ['sometimes', 'array'],
            'accessibility_preferences.textScale' => ['sometimes', 'numeric', 'min:0.85', 'max:1.5'],
            'accessibility_preferences.highContrast' => ['sometimes', 'boolean'],
            'accessibility_preferences.reducedMotion' => ['sometimes', 'boolean'],
            'accessibility_preferences.cameraShake' => ['sometimes', 'boolean'],
            'accessibility_preferences.screenEffectsIntensity' => ['sometimes', 'in:off,reduced,full'],
            'accessibility_preferences.subtitles' => ['sometimes', 'boolean'],
            'accessibility_preferences.subtitleSize' => ['sometimes', 'in:small,medium,large'],
            'accessibility_preferences.subtitleBackground' => ['sometimes', 'in:none,subtle,solid'],
            'accessibility_preferences.subtitleDurationMin' => ['sometimes', 'numeric', 'min:1.0', 'max:10.0'],
            'accessibility_preferences.subtitleShowSpeaker' => ['sometimes', 'boolean'],
            'accessibility_preferences.mouseSensitivity' => ['sometimes', 'numeric', 'min:0.2', 'max:3.0'],
            'accessibility_preferences.mobileSensitivity' => ['sometimes', 'numeric', 'min:0.2', 'max:3.0'],
            'accessibility_preferences.invertY' => ['sometimes', 'boolean'],
            'accessibility_preferences.toggleSprint' => ['sometimes', 'boolean'],
            'accessibility_preferences.toggleBlock' => ['sometimes', 'boolean'],
            'accessibility_preferences.masterVolume' => ['sometimes', 'numeric', 'min:0', 'max:100'],
            'accessibility_preferences.musicVolume' => ['sometimes', 'numeric', 'min:0', 'max:100'],
            'accessibility_preferences.sfxVolume' => ['sometimes', 'numeric', 'min:0', 'max:100'],
            'accessibility_preferences.ambienceVolume' => ['sometimes', 'numeric', 'min:0', 'max:100'],
            'accessibility_preferences.voiceVolume' => ['sometimes', 'numeric', 'min:0', 'max:100'],
            'accessibility_preferences.uiVolume' => ['sometimes', 'numeric', 'min:0', 'max:100'],
            'accessibility_preferences.keybindings' => ['sometimes', 'array'],
            'accessibility_preferences.gamepad' => ['sometimes', 'array'],
        ]);

        if (isset($validated['preferred_locale'])) {
            $loc = strtolower(trim($validated['preferred_locale']));
            if (!in_array($loc, $enabledCodes, true)) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Requested UI language is not enabled or supported.',
                ], 422);
            }
            $user->preferred_locale = $loc;
        }

        if (isset($validated['subtitle_locale'])) {
            $subLoc = strtolower(trim($validated['subtitle_locale']));
            if (!in_array($subLoc, $enabledCodes, true)) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Requested subtitle language is not enabled or supported.',
                ], 422);
            }
            $user->subtitle_locale = $subLoc;
        }

        $defaults = self::defaultAccessibilityPreferences();
        $existing = is_array($user->accessibility_preferences) ? $user->accessibility_preferences : [];
        $incoming = $validated['accessibility_preferences'] ?? [];

        if (isset($incoming['keybindings']) && is_array($incoming['keybindings'])) {
            $allowedActions = array_keys($defaults['keybindings']);
            $cleanKeys = [];
            foreach ($incoming['keybindings'] as $action => $keyVal) {
                if (in_array($action, $allowedActions, true) && is_string($keyVal) && strlen($keyVal) >= 1 && strlen($keyVal) <= 16) {
                    $cleanKeys[$action] = $keyVal;
                }
            }
            $incoming['keybindings'] = array_merge(
                $defaults['keybindings'],
                is_array($existing['keybindings'] ?? null) ? $existing['keybindings'] : [],
                $cleanKeys
            );
        }

        $merged = array_merge($defaults, $existing, $incoming);
        $user->accessibility_preferences = $merged;
        $user->save();

        return response()->json([
            'status' => 'success',
            'message' => 'Localization and accessibility preferences saved.',
            'data' => [
                'preferred_locale' => $user->preferred_locale ?: Language::getDefaultCode(),
                'subtitle_locale' => $user->subtitle_locale ?: ($user->preferred_locale ?: Language::getDefaultCode()),
                'accessibility_preferences' => $merged,
            ],
        ]);
    }
}
