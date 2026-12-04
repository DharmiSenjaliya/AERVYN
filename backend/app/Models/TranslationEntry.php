<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TranslationEntry extends Model
{
    public const STATUSES = ['draft', 'pending_review', 'approved', 'published'];

    protected $fillable = [
        'language_code',
        'namespace',
        'translation_key',
        'source_text',
        'translated_text',
        'status',
        'reviewer_id',
        'reviewed_at',
        'updated_by',
    ];

    protected function casts(): array
    {
        return [
            'reviewed_at' => 'datetime',
        ];
    }

    public function reviewer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewer_id');
    }

    /**
     * Canonical English source catalog tracked for translation review & missing-key detection.
     */
    public static function starterSourceCatalog(): array
    {
        return [
            ['namespace' => 'nav', 'key' => 'nav.play_now', 'source' => 'Play Now'],
            ['namespace' => 'nav', 'key' => 'nav.demo', 'source' => 'Demo'],
            ['namespace' => 'nav', 'key' => 'nav.presentation', 'source' => 'Presentation'],
            ['namespace' => 'menu', 'key' => 'menu.continuum_paused', 'source' => 'Continuum Paused'],
            ['namespace' => 'menu', 'key' => 'menu.resume_game', 'source' => 'Resume Game'],
            ['namespace' => 'menu', 'key' => 'menu.cloud_save', 'source' => 'Cloud Save Progress'],
            ['namespace' => 'menu', 'key' => 'menu.settings', 'source' => 'Audio & System Settings'],
            ['namespace' => 'gameHud', 'key' => 'gameHud.vitals', 'source' => 'Vitals'],
            ['namespace' => 'gameHud', 'key' => 'gameHud.chrono_power', 'source' => 'Chrono Power'],
            ['namespace' => 'gameHud', 'key' => 'gameHud.press_interact', 'source' => 'Press [E] to Interact'],
            ['namespace' => 'story', 'key' => 'story.eloria_intro_1', 'source' => 'Step carefully, traveler. The stones of this courtyard have slumbered for eight centuries.'],
            ['namespace' => 'story', 'key' => 'story.kael_intro_1', 'source' => 'Hold right there! Stay inside the temporal shield before the vortex tears the floor away!'],
            ['namespace' => 'story', 'key' => 'story.echo9_intro_1', 'source' => 'Temporal Keystone signature verified. Welcome, Traveler.'],
            ['namespace' => 'subtitles', 'key' => 'subtitles.w1_intro_1', 'source' => 'Beyond the veil of linear time, the ancient citadel of Aervyn rests in eternal stillness.'],
            ['namespace' => 'subtitles', 'key' => 'subtitles.w1_intro_3', 'source' => 'Awaken, Traveler. The continuum calls for your guidance.'],
            ['namespace' => 'subtitles', 'key' => 'subtitles.w2_intro_1', 'source' => 'Emerging through the portal, the world of 2026 is suspended mid-cataclysm.'],
            ['namespace' => 'settings', 'key' => 'settings.title', 'source' => 'System Configuration'],
            ['namespace' => 'settings', 'key' => 'settings.language', 'source' => 'Interface Language'],
            ['namespace' => 'settings', 'key' => 'settings.subtitle_language', 'source' => 'Subtitle Language'],
            ['namespace' => 'accessibility', 'key' => 'accessibility.text_scale', 'source' => 'Text Size Scale'],
            ['namespace' => 'accessibility', 'key' => 'accessibility.high_contrast', 'source' => 'High-Contrast Mode'],
            ['namespace' => 'accessibility', 'key' => 'accessibility.reduced_motion', 'source' => 'Reduce Motion & Screen Effects'],
            ['namespace' => 'accessibility', 'key' => 'accessibility.screen_effects', 'source' => 'Screen Effects Intensity'],
            ['namespace' => 'notifications', 'key' => 'notifications.saved_cloud', 'source' => 'Temporal Continuum Progress Saved to Cloud!'],
        ];
    }

    /**
     * Starter translations stored with honest review status ('pending_review' / 'draft').
     * Intentional sparse omissions highlight real missing-key detection in Admin Localization.
     */
    public static function starterLocalizedSamples(): array
    {
        return [
            'gu' => [
                'nav.play_now' => ['હવે રમો', 'published'],
                'nav.demo' => ['ડેમો', 'published'],
                'menu.continuum_paused' => ['સમય પ્રવાહ વિરામ', 'published'],
                'menu.resume_game' => ['રમત ફરી શરૂ કરો', 'published'],
                'menu.cloud_save' => ['ક્લાઉડમાં પ્રગતિ સાચવો', 'published'],
                'gameHud.vitals' => ['જીવનશક્તિ', 'published'],
                'gameHud.chrono_power' => ['ક્રોનો ઊર્જા', 'published'],
                'story.eloria_intro_1' => ['સાવધાનીથી પગ મૂકો, યાત્રી. આ પ્રાંગણના પથ્થરો આઠ સદીઓથી શાંત સૂતા છે.', 'published'],
                'subtitles.w1_intro_1' => ['રેખીય સમયના પડદાની પેલે પાર, એર્વિનનો પ્રાચીન ગઢ અનંત શાંતિમાં વિશ્રામ કરે છે.', 'published'],
                'settings.language' => ['ઇન્ટરફેસ ભાષા', 'published'],
                'settings.subtitle_language' => ['સબટાઇટલ ભાષા', 'published'],
                'accessibility.high_contrast' => ['હાઈ-કોન્ટ્રાસ્ટ મોડ', 'published'],
            ],
            'hi' => [
                'nav.play_now' => ['अभी खेलें', 'pending_review'],
                'nav.demo' => ['डेमो', 'pending_review'],
                'menu.continuum_paused' => ['समय प्रवाह विराम', 'pending_review'],
                'menu.resume_game' => ['खेल फिर से शुरू करें', 'pending_review'],
                'gameHud.vitals' => ['जीवन शक्ति', 'pending_review'],
                'gameHud.chrono_power' => ['क्रोनो ऊर्जा', 'pending_review'],
                'story.eloria_intro_1' => ['सावधानी से कदम रखें, यात्री। इस प्रांगण के पत्थर आठ सदियों से शांत सो रहे हैं।', 'draft'],
                'subtitles.w1_intro_1' => ['रेखीय समय के पर्दे के पार, एर्विन का प्राचीन गढ़ अनंत शांति में विश्राम कर रहा है।', 'draft'],
                'settings.language' => ['इंटरफ़ेस भाषा', 'pending_review'],
                'accessibility.high_contrast' => ['हाई-कंट्रास्ट मोड', 'pending_review'],
            ],
            'es' => [
                'nav.play_now' => ['Jugar ahora', 'pending_review'],
                'nav.demo' => ['Demo', 'pending_review'],
                'menu.continuum_paused' => ['Continuo en pausa', 'pending_review'],
                'menu.resume_game' => ['Reanudar partida', 'pending_review'],
                'gameHud.vitals' => ['Vitalidad', 'pending_review'],
                'gameHud.chrono_power' => ['Energía Crono', 'pending_review'],
                'story.eloria_intro_1' => ['Camina con cuidado, viajero. Las piedras de este patio han dormido durante ocho siglos.', 'draft'],
                'subtitles.w1_intro_1' => ['Más allá del velo del tiempo lineal, la antigua ciudadela de Aervyn descansa en calma eterna.', 'draft'],
                'settings.language' => ['Idioma de la interfaz', 'pending_review'],
            ],
            'fr' => [
                'nav.play_now' => ['Jouer', 'pending_review'],
                'nav.demo' => ['Démo', 'pending_review'],
                'menu.continuum_paused' => ['Continuum en pause', 'pending_review'],
                'menu.resume_game' => ['Reprendre la partie', 'pending_review'],
                'gameHud.vitals' => ['Signes vitaux', 'pending_review'],
                'gameHud.chrono_power' => ['Énergie Chrono', 'pending_review'],
                'settings.language' => ['Langue de l’interface', 'pending_review'],
            ],
            'de' => [
                'nav.play_now' => ['Jetzt spielen', 'pending_review'],
                'menu.continuum_paused' => ['Kontinuum pausiert', 'pending_review'],
                'menu.resume_game' => ['Spiel fortsetzen', 'pending_review'],
                'gameHud.vitals' => ['Vitalwerte', 'pending_review'],
                'settings.language' => ['Oberflächensprache', 'pending_review'],
            ],
            'ja' => [
                'nav.play_now' => ['今すぐプレイ', 'pending_review'],
                'menu.continuum_paused' => ['タイムライン一時停止', 'pending_review'],
                'menu.resume_game' => ['ゲームを再開', 'pending_review'],
                'gameHud.vitals' => ['バイタル', 'pending_review'],
                'settings.language' => ['表示言語', 'pending_review'],
            ],
            'pt' => [
                'nav.play_now' => ['Jogar agora', 'pending_review'],
                'menu.continuum_paused' => ['Continuum pausado', 'pending_review'],
                'menu.resume_game' => ['Retomar jogo', 'pending_review'],
                'gameHud.vitals' => ['Vitais', 'pending_review'],
                'settings.language' => ['Idioma da interface', 'pending_review'],
            ],
            'ar' => [
                'nav.play_now' => ['العب الآن', 'draft'],
                'menu.continuum_paused' => ['تم إيقاف المسار الزمني مؤقتاً', 'draft'],
                'menu.resume_game' => ['استئناف اللعب', 'draft'],
                'gameHud.vitals' => ['المؤشرات الحيوية', 'draft'],
                'settings.language' => ['لغة الواجهة', 'draft'],
            ],
        ];
    }

    public static function ensureStarterCatalog(): void
    {
        if (self::where('language_code', 'en')->count() > 0) {
            return;
        }

        $now = now();
        $catalog = self::starterSourceCatalog();
        $rows = [];

        foreach ($catalog as $item) {
            $rows[] = [
                'language_code' => 'en',
                'namespace' => $item['namespace'],
                'translation_key' => $item['key'],
                'source_text' => $item['source'],
                'translated_text' => $item['source'],
                'status' => 'published',
                'created_at' => $now,
                'updated_at' => $now,
            ];
        }

        foreach (self::starterLocalizedSamples() as $lang => $entries) {
            foreach ($catalog as $item) {
                if (!isset($entries[$item['key']])) {
                    continue;
                }
                [$text, $status] = $entries[$item['key']];
                $rows[] = [
                    'language_code' => $lang,
                    'namespace' => $item['namespace'],
                    'translation_key' => $item['key'],
                    'source_text' => $item['source'],
                    'translated_text' => $text,
                    'status' => $status,
                    'created_at' => $now,
                    'updated_at' => $now,
                ];
            }
        }

        self::insertOrIgnore($rows);
    }
}
