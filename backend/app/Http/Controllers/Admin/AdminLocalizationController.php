<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdminActivityLog;
use App\Models\Language;
use App\Models\TranslationEntry;
use Illuminate\Http\Request;

class AdminLocalizationController extends Controller
{
    public function index(Request $request)
    {
        Language::ensureDefaults();
        TranslationEntry::ensureStarterCatalog();

        $languages = Language::orderBy('sort_order')->get();
        $sourceEntries = TranslationEntry::where('language_code', 'en')
            ->orderBy('namespace')
            ->orderBy('translation_key')
            ->get();

        $sourceCount = max(1, $sourceEntries->count());
        $allEntries = TranslationEntry::orderBy('namespace')
            ->orderBy('translation_key')
            ->get();

        $byLang = $allEntries->groupBy('language_code');

        $languageSummaries = $languages->map(function (Language $lang) use ($sourceEntries, $sourceCount, $byLang) {
            $rows = $byLang->get($lang->code, collect());
            $translatedNonEmpty = $rows->filter(fn ($r) => is_string($r->translated_text) && trim($r->translated_text) !== '');
            $presentKeys = $translatedNonEmpty->pluck('translation_key')->all();

            $missingCount = 0;
            foreach ($sourceEntries as $src) {
                if (!in_array($src->translation_key, $presentKeys, true)) {
                    $missingCount++;
                }
            }

            $statusCounts = [
                'published' => $translatedNonEmpty->where('status', 'published')->count(),
                'approved' => $translatedNonEmpty->where('status', 'approved')->count(),
                'pending_review' => $translatedNonEmpty->where('status', 'pending_review')->count(),
                'draft' => $translatedNonEmpty->where('status', 'draft')->count(),
                'missing' => $missingCount,
            ];

            $translatedCount = $translatedNonEmpty->count();
            $verifiedCount = $statusCounts['published'] + $statusCounts['approved'];

            return [
                'id' => $lang->id,
                'code' => $lang->code,
                'name' => $lang->name,
                'native_name' => $lang->native_name,
                'direction' => $lang->direction,
                'is_enabled' => (bool) $lang->is_enabled,
                'is_default' => (bool) $lang->is_default,
                'fallback_code' => $lang->fallback_code,
                'translation_coverage_note' => $lang->translation_coverage_note,
                'sort_order' => $lang->sort_order,
                'source_keys' => $sourceCount,
                'translated_keys' => $translatedCount,
                'completeness_percent' => round(min(100, ($translatedCount / $sourceCount) * 100), 1),
                'verified_percent' => round(min(100, ($verifiedCount / $sourceCount) * 100), 1),
                'status_breakdown' => $statusCounts,
            ];
        })->values();

        $selectedLang = strtolower((string) $request->query('language', 'gu'));
        $filterStatus = $request->query('status', 'all');
        $filterNamespace = $request->query('namespace', 'all');
        $search = strtolower(trim((string) $request->query('search', '')));

        $targetRowsByKey = ($byLang->get($selectedLang, collect()))->keyBy('translation_key');

        $mergedCatalog = $sourceEntries->map(function (TranslationEntry $src) use ($selectedLang, $targetRowsByKey) {
            $target = $targetRowsByKey->get($src->translation_key);
            $hasTranslation = $target && is_string($target->translated_text) && trim($target->translated_text) !== '';

            return [
                'id' => $target?->id,
                'language_code' => $selectedLang,
                'namespace' => $src->namespace,
                'translation_key' => $src->translation_key,
                'source_text' => $src->source_text,
                'translated_text' => $target?->translated_text ?? '',
                'status' => $hasTranslation ? $target->status : 'missing',
                'reviewed_at' => $target?->reviewed_at?->toIso8601String(),
                'updated_at' => $target?->updated_at?->toIso8601String(),
            ];
        });

        $filteredEntries = $mergedCatalog->filter(function ($item) use ($filterStatus, $filterNamespace, $search) {
            if ($filterStatus !== 'all' && $item['status'] !== $filterStatus) {
                return false;
            }
            if ($filterNamespace !== 'all' && $item['namespace'] !== $filterNamespace) {
                return false;
            }
            if ($search !== '') {
                $haystack = strtolower($item['translation_key'] . ' ' . $item['source_text'] . ' ' . $item['translated_text']);
                if (!str_contains($haystack, $search)) {
                    return false;
                }
            }
            return true;
        })->values();

        $namespaces = $sourceEntries->pluck('namespace')->unique()->values();

        return response()->json([
            'status' => 'success',
            'data' => [
                'languages' => $languageSummaries,
                'selected_language' => $selectedLang,
                'namespaces' => $namespaces,
                'entries' => $filteredEntries,
                'allowed_statuses' => TranslationEntry::STATUSES,
            ],
        ]);
    }

    public function updateLanguage(Request $request, string $code)
    {
        Language::ensureDefaults();
        $lang = Language::where('code', strtolower(trim($code)))->firstOrFail();

        $validated = $request->validate([
            'is_enabled' => ['sometimes', 'boolean'],
            'is_default' => ['sometimes', 'boolean'],
            'translation_coverage_note' => ['sometimes', 'nullable', 'string', 'max:255'],
        ]);

        if (isset($validated['is_enabled']) && $validated['is_enabled'] === false) {
            if ($lang->is_default) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Cannot disable the active default language. Set another default language first.',
                ], 422);
            }
            $lang->is_enabled = false;
        } elseif (isset($validated['is_enabled']) && $validated['is_enabled'] === true) {
            $lang->is_enabled = true;
        }

        if (!empty($validated['is_default'])) {
            $lang->is_enabled = true;
            Language::where('code', '!=', $lang->code)->update(['is_default' => false]);
            $lang->is_default = true;
        }

        if (array_key_exists('translation_coverage_note', $validated)) {
            $lang->translation_coverage_note = $validated['translation_coverage_note'];
        }

        $lang->save();

        AdminActivityLog::log(
            'localization.language_updated',
            'language',
            $lang->code,
            [
                'is_enabled' => $lang->is_enabled,
                'is_default' => $lang->is_default,
            ]
        );

        return response()->json([
            'status' => 'success',
            'message' => "Language '{$lang->name}' configuration updated.",
            'data' => $lang,
        ]);
    }

    public function upsertEntry(Request $request)
    {
        Language::ensureDefaults();
        TranslationEntry::ensureStarterCatalog();

        $validated = $request->validate([
            'language_code' => ['required', 'string', 'max:16', 'exists:languages,code'],
            'namespace' => ['required', 'string', 'max:64'],
            'translation_key' => ['required', 'string', 'max:160'],
            'source_text' => ['nullable', 'string'],
            'translated_text' => ['nullable', 'string'],
            'status' => ['required', 'in:' . implode(',', TranslationEntry::STATUSES)],
        ]);

        $langCode = strtolower(trim($validated['language_code']));
        $sourceRef = TranslationEntry::where('language_code', 'en')
            ->where('translation_key', $validated['translation_key'])
            ->first();

        $sourceText = $validated['source_text'] ?? $sourceRef?->source_text ?? $validated['translation_key'];

        // Guarantee English source key exists if admin creates a brand-new translation key
        if ($langCode !== 'en' && !$sourceRef) {
            TranslationEntry::firstOrCreate(
                ['language_code' => 'en', 'translation_key' => $validated['translation_key']],
                [
                    'namespace' => $validated['namespace'],
                    'source_text' => $sourceText,
                    'translated_text' => $sourceText,
                    'status' => 'published',
                    'updated_by' => $request->user()->id,
                ]
            );
        }

        $isReviewDecision = in_array($validated['status'], ['approved', 'published'], true);

        $entry = TranslationEntry::updateOrCreate(
            [
                'language_code' => $langCode,
                'translation_key' => $validated['translation_key'],
            ],
            [
                'namespace' => $validated['namespace'],
                'source_text' => $sourceText,
                'translated_text' => $validated['translated_text'],
                'status' => $validated['status'],
                'reviewer_id' => $isReviewDecision ? $request->user()->id : null,
                'reviewed_at' => $isReviewDecision ? now() : null,
                'updated_by' => $request->user()->id,
            ]
        );

        AdminActivityLog::log(
            'localization.translation_upserted',
            'translation_entry',
            (string) $entry->id,
            [
                'language_code' => $langCode,
                'translation_key' => $entry->translation_key,
                'status' => $entry->status,
            ]
        );

        return response()->json([
            'status' => 'success',
            'message' => 'Translation entry saved.',
            'data' => $entry,
        ]);
    }

    public function updateEntryStatus(Request $request, int $id)
    {
        $entry = TranslationEntry::findOrFail($id);

        $validated = $request->validate([
            'status' => ['required', 'in:' . implode(',', TranslationEntry::STATUSES)],
        ]);

        if (in_array($validated['status'], ['approved', 'published'], true) && (!is_string($entry->translated_text) || trim($entry->translated_text) === '')) {
            return response()->json([
                'status' => 'error',
                'message' => 'Cannot approve or publish an empty translation.',
            ], 422);
        }

        $entry->status = $validated['status'];
        if (in_array($validated['status'], ['approved', 'published'], true)) {
            $entry->reviewer_id = $request->user()->id;
            $entry->reviewed_at = now();
        }
        $entry->updated_by = $request->user()->id;
        $entry->save();

        AdminActivityLog::log(
            'localization.translation_status_changed',
            'translation_entry',
            (string) $entry->id,
            [
                'language_code' => $entry->language_code,
                'translation_key' => $entry->translation_key,
                'status' => $entry->status,
            ]
        );

        return response()->json([
            'status' => 'success',
            'message' => "Translation marked as '{$entry->status}'.",
            'data' => $entry,
        ]);
    }
}
