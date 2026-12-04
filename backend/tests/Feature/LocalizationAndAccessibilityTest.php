<?php

namespace Tests\Feature;

use App\Models\Language;
use App\Models\TranslationEntry;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Tests\TestCase;

class LocalizationAndAccessibilityTest extends TestCase
{
    use DatabaseTransactions;

    public function test_public_localization_config_lists_default_and_supported_languages_with_rtl_support(): void
    {
        $res = $this->getJson('/api/localization/config');

        $res->assertStatus(200)
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.default_language', 'gu')
            ->assertJsonPath('data.fallback_language', 'en');

        $languages = collect($res->json('data.languages'));
        $codes = $languages->pluck('code')->all();

        foreach (['en', 'gu', 'hi', 'es', 'fr', 'de', 'ja', 'pt', 'ar'] as $expected) {
            $this->assertContains($expected, $codes);
        }

        $ar = $languages->firstWhere('code', 'ar');
        $this->assertEquals('rtl', $ar['direction']);
    }

    public function test_public_bundle_falls_back_cleanly_for_unknown_or_disabled_language(): void
    {
        Language::ensureDefaults();
        Language::where('code', 'pt')->update(['is_enabled' => false]);

        $unknown = $this->getJson('/api/localization/bundle/xx');
        $unknown->assertStatus(200)
            ->assertJsonPath('data.requested_code', 'xx')
            ->assertJsonPath('data.active_code', 'gu')
            ->assertJsonPath('data.fallback_used', true);

        $disabled = $this->getJson('/api/localization/bundle/pt');
        $disabled->assertStatus(200)
            ->assertJsonPath('data.requested_code', 'pt')
            ->assertJsonPath('data.active_code', 'gu')
            ->assertJsonPath('data.fallback_used', true);
    }

    public function test_authenticated_player_can_persist_language_and_accessibility_preferences(): void
    {
        $player = User::factory()->create(['role' => 'player', 'is_active' => true]);

        $this->getJson('/api/player/preferences')->assertStatus(401);

        $initial = $this->actingAs($player, 'sanctum')->getJson('/api/player/preferences');
        $initial->assertStatus(200)
            ->assertJsonPath('data.preferred_locale', 'gu')
            ->assertJsonPath('data.subtitle_locale', 'gu');

        $save = $this->actingAs($player, 'sanctum')->putJson('/api/player/preferences', [
            'preferred_locale' => 'gu',
            'subtitle_locale' => 'hi',
            'accessibility_preferences' => [
                'textScale' => 1.15,
                'highContrast' => true,
                'reducedMotion' => true,
                'cameraShake' => false,
                'screenEffectsIntensity' => 'reduced',
                'subtitles' => true,
                'subtitleSize' => 'large',
                'subtitleBackground' => 'solid',
                'mouseSensitivity' => 1.4,
                'mobileSensitivity' => 1.3,
                'invertY' => true,
                'toggleSprint' => true,
                'toggleBlock' => true,
                'keybindings' => [
                    'jump' => 'k',
                    'interact' => 'r',
                ],
            ],
        ]);

        $save->assertStatus(200)
            ->assertJsonPath('data.preferred_locale', 'gu')
            ->assertJsonPath('data.subtitle_locale', 'hi')
            ->assertJsonPath('data.accessibility_preferences.highContrast', true)
            ->assertJsonPath('data.accessibility_preferences.reducedMotion', true)
            ->assertJsonPath('data.accessibility_preferences.cameraShake', false)
            ->assertJsonPath('data.accessibility_preferences.screenEffectsIntensity', 'reduced')
            ->assertJsonPath('data.accessibility_preferences.toggleSprint', true)
            ->assertJsonPath('data.accessibility_preferences.toggleBlock', true)
            ->assertJsonPath('data.accessibility_preferences.keybindings.jump', 'k')
            ->assertJsonPath('data.accessibility_preferences.keybindings.interact', 'r');

        // Reject unsupported language codes
        $bad = $this->actingAs($player, 'sanctum')->putJson('/api/player/preferences', [
            'preferred_locale' => 'zz',
        ]);
        $bad->assertStatus(422);
    }

    public function test_admin_localization_rbac_and_translation_approval_workflow(): void
    {
        $player = User::factory()->create(['role' => 'player', 'is_active' => true]);
        $supportManager = User::factory()->create(['role' => 'support_manager', 'is_active' => true]);
        $gameManager = User::factory()->create(['role' => 'game_manager', 'is_active' => true, 'is_banned' => false]);

        $this->actingAs($player, 'sanctum')->getJson('/api/admin/localization')->assertStatus(403);
        $this->actingAs($supportManager, 'sanctum')->getJson('/api/admin/localization')->assertStatus(403);

        // Authorized game_manager inspects missing Gujarati keys
        $missingRes = $this->actingAs($gameManager, 'sanctum')
            ->getJson('/api/admin/localization?language=gu&status=missing');
        $missingRes->assertStatus(200);
        $this->assertGreaterThan(0, count($missingRes->json('data.entries')));

        // Create/update a draft translation then promote it to published
        $draftRes = $this->actingAs($gameManager, 'sanctum')->postJson('/api/admin/localization/entries', [
            'language_code' => 'gu',
            'namespace' => 'story',
            'translation_key' => 'story.kael_intro_1',
            'source_text' => 'Hold right there!',
            'translated_text' => '',
            'status' => 'draft',
        ]);
        $draftRes->assertStatus(200);
        $entryId = $draftRes->json('data.id');

        // Empty text cannot be approved/published
        $this->actingAs($gameManager, 'sanctum')
            ->postJson("/api/admin/localization/entries/{$entryId}/status", ['status' => 'published'])
            ->assertStatus(422);

        // Update with real translation and publish
        $publishRes = $this->actingAs($gameManager, 'sanctum')->postJson('/api/admin/localization/entries', [
            'language_code' => 'gu',
            'namespace' => 'story',
            'translation_key' => 'story.kael_intro_1',
            'source_text' => 'Hold right there!',
            'translated_text' => 'ત્યાં જ ઊભા રહો!',
            'status' => 'published',
        ]);
        $publishRes->assertStatus(200)
            ->assertJsonPath('data.status', 'published');

        // Published override now appears in public bundle
        $bundleRes = $this->getJson('/api/localization/bundle/gu');
        $bundleRes->assertStatus(200)
            ->assertJsonPath('data.active_code', 'gu');
        $this->assertSame('ત્યાં જ ઊભા રહો!', $bundleRes->json('data.overrides')['story.kael_intro_1'] ?? null);

        // Cannot disable default Gujarati language
        $this->actingAs($gameManager, 'sanctum')
            ->putJson('/api/admin/localization/languages/gu', ['is_enabled' => false])
            ->assertStatus(422);

        // Can toggle non-default language off and back on
        $this->actingAs($gameManager, 'sanctum')
            ->putJson('/api/admin/localization/languages/ar', ['is_enabled' => false])
            ->assertStatus(200)
            ->assertJsonPath('data.is_enabled', false);

        $this->actingAs($gameManager, 'sanctum')
            ->putJson('/api/admin/localization/languages/ar', ['is_enabled' => true])
            ->assertStatus(200)
            ->assertJsonPath('data.is_enabled', true);

        $this->assertTrue(TranslationEntry::where('language_code', 'gu')->where('translation_key', 'story.kael_intro_1')->where('status', 'published')->exists());
    }
}
