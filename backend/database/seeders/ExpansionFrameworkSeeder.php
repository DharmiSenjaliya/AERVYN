<?php

namespace Database\Seeders;

use App\Models\ContentModule;
use App\Models\ContentModuleVersion;
use App\Models\ExpansionChapter;
use App\Models\ExpansionEntity;
use App\Models\ExpansionMission;
use App\Models\ExpansionWorld;
use App\Models\GameSetting;
use Illuminate\Database\Seeder;

class ExpansionFrameworkSeeder extends Seeder
{
    /**
     * Seed the v1.2 Content Expansion Framework blueprint.
     * IMPORTANT: All expansion entries remain in 'in_development' status and
     * expansion feature flags remain disabled ('false') by default so players
     * do not see unfinished or unpublished expansion content.
     */
    public function run(): void
    {
        // Feature flags for v1.2 expansion gating (disabled by default until published/QA approved)
        $flags = [
            'feature_expansion_enabled' => ['false', 'Master toggle for v1.2 content expansion modules'],
            'feature_timeless_city_enabled' => ['false', 'Enable The Timeless City expansion world'],
            'feature_new_boss_enabled' => ['false', 'Enable v1.2 Paradox Warden boss encounters'],
            'feature_new_missions_enabled' => ['false', 'Enable v1.2 expansion chapters and missions'],
        ];
        foreach ($flags as $key => [$defaultVal, $desc]) {
            GameSetting::firstOrCreate(
                ['key' => $key],
                ['value' => $defaultVal, 'description' => $desc, 'category' => 'features']
            );
        }

        // Primary v1.2 Narrative Framework Module: AERVYN: ECHOES BEYOND TIME
        $module = ContentModule::updateOrCreate(
            ['module_key' => 'echoes_beyond_time'],
            [
                'title' => 'AERVYN: ECHOES BEYOND TIME',
                'version' => '1.2.0-framework',
                'description' => 'Framework blueprint for post-campaign expansion following anomalous temporal echoes beyond the base timeline.',
                'story_category' => 'post_campaign_expansion',
                'content_type' => 'story_expansion',
                'status' => 'in_development',
                'access_model' => 'optional_dlc',
                'required_game_version' => '1.1.2',
                'prerequisites' => ['campaign_completed'],
                'media_refs' => [
                    'thumbnail' => '/assets/aervyn-logo.png',
                    'banner' => '/assets/aervyn-logo.png',
                    'trailer_status' => 'pending_production',
                ],
                'world_refs' => ['timeless_city'],
                'mission_refs' => ['exp_m1_residual_signal', 'exp_m2_unrecorded_archive', 'exp_m3_clockwork_breach'],
                'character_refs' => [
                    'the_timekeeper',
                    'the_silent_cartographer',
                    'the_memory_warden',
                    'the_paradox_child',
                    'the_last_observer',
                ],
                'reward_refs' => ['exp_ach_timeless_city', 'exp_ach_paradox_warden', 'exp_col_echo_crystals'],
                'feature_flag_key' => 'expansion_enabled',
                'announcement_enabled' => false,
                'announcement_title' => 'AERVYN: ECHOES BEYOND TIME (Framework Preview)',
                'announcement_body' => 'Post-campaign expansion framework prepared. Content remains in development.',
                'localization_keys' => [
                    'title' => 'exp.echoes_beyond_time.title',
                    'description' => 'exp.echoes_beyond_time.description',
                ],
                'metadata' => [
                    'implementation_stage' => 'framework_only',
                    'replaces_base_endings' => false,
                    'notes' => 'Concept architecture only; does not represent shipped playable DLC assets.',
                ],
            ]
        );

        ContentModuleVersion::firstOrCreate(
            ['module_id' => $module->id, 'version' => '1.2.0-framework'],
            [
                'change_summary' => 'Initial v1.2 expansion framework baseline seeded (status: in_development).',
                'status_at_snapshot' => 'in_development',
                'is_current' => true,
                'snapshot_payload' => [
                    'module_key' => $module->module_key,
                    'title' => $module->title,
                    'status' => $module->status,
                    'access_model' => $module->access_model,
                ],
            ]
        );

        // Expansion World Framework: THE TIMELESS CITY
        $world = ExpansionWorld::updateOrCreate(
            ['world_key' => 'timeless_city'],
            [
                'module_id' => $module->id,
                'name' => 'THE TIMELESS CITY',
                'description' => 'An abandoned ancient-futuristic civilization suspended outside normal chronology amidst floating ruins and temporal rivers.',
                'timeline_label' => 'Outside Linear Chronology (Epoch ?)',
                'environment_type' => 'ancient_futuristic_sky_citadel',
                'lighting_profile' => [
                    'ambient_color' => '#312E81',
                    'ambient_intensity' => 0.48,
                    'key_light_color' => '#F5B942',
                    'accent_light_color' => '#38BDF8',
                    'sky_tone' => '#050816',
                ],
                'weather_profile' => [
                    'fog_density' => 0.032,
                    'fog_color' => '#0F172A',
                    'particle_mode' => 'temporal_dust_drift',
                ],
                'music_profile' => [
                    'track_key' => 'music_timeless_city_theme',
                    'audio_system_mode' => 'EXPLORATION_EXPANSION',
                    'asset_status' => 'voice_and_score_pending',
                ],
                'ambient_audio_profile' => [
                    'ambience_key' => 'amb_timeless_resonance',
                    'audio_system_hook' => 'AmbientManager.startWorldAmbience',
                ],
                'unlock_requirements' => ['campaign_completed' => true, 'min_level' => 3],
                'completion_requirements' => ['boss_defeated' => 'the_paradox_warden', 'min_chapters_complete' => 6],
                'story_flag_prefix' => 'exp_tc_',
                'status' => 'in_development',
                'display_order' => 5,
                'metadata' => [
                    'visual_direction' => [
                        'floating_architecture',
                        'ancient_stone_structures',
                        'futuristic_temporal_machinery',
                        'broken_clock_towers',
                        'floating_bridges',
                        'temporal_rivers',
                        'suspended_ruins',
                        'blue_violet_energy',
                        'gold_ancient_technology',
                        'dense_fog',
                        'vertical_spaces',
                    ],
                    'implementation_stage' => 'framework_hook_ready',
                ],
            ]
        );

        // 6 Expansion Chapters
        $chapters = [
            ['THE_RESIDUAL_ECHO', 1, 'Chapter 1 — THE RESIDUAL ECHO', 'An unexplained temporal signal appears after the main campaign.', [], ['exp_tc_signal_decoded']],
            ['THE_HIDDEN_ERA', 2, 'Chapter 2 — THE HIDDEN ERA', 'Evidence emerges of an unrecorded timeline outside the core archive.', ['exp_tc_signal_decoded'], ['exp_tc_hidden_era_verified']],
            ['THE_TIMELESS_CITY', 3, 'Chapter 3 — THE TIMELESS CITY', 'Entry into an abandoned ancient-futuristic citadel suspended outside chronology.', ['exp_tc_hidden_era_verified'], ['exp_tc_entered_city']],
            ['THE_MEMORY_OF_TOMORROW', 4, 'Chapter 4 — THE MEMORY OF TOMORROW', 'Fragmented memories from divergent futures materialize across the city.', ['exp_tc_entered_city'], ['exp_tc_memories_gathered']],
            ['THE_LAST_PARADOX', 5, 'Chapter 5 — THE LAST PARADOX', 'A paradox guardian confronts the traveler to halt timeline convergence.', ['exp_tc_memories_gathered'], ['exp_tc_paradox_warden_defeated']],
            ['BEYOND_THE_ECHO', 6, 'Chapter 6 — BEYOND THE ECHO', 'The true architecture of the temporal network opens future horizons.', ['exp_tc_paradox_warden_defeated'], ['exp_tc_expansion_complete']],
        ];

        $chapterIds = [];
        foreach ($chapters as [$key, $num, $title, $synopsis, $reqFlags, $doneFlags]) {
            $ch = ExpansionChapter::updateOrCreate(
                ['chapter_key' => $key],
                [
                    'module_id' => $module->id,
                    'world_id' => $world->id,
                    'chapter_number' => $num,
                    'title' => $title,
                    'synopsis' => $synopsis,
                    'required_flags' => $reqFlags,
                    'completion_flags' => $doneFlags,
                    'status' => 'in_development',
                    'localization_keys' => [
                        'title' => "exp.chapter.{$key}.title",
                        'synopsis' => "exp.chapter.{$key}.synopsis",
                    ],
                ]
            );
            $chapterIds[$key] = $ch->id;
        }

        // Reusable Mission Definitions (Main, Side, Optional)
        $missions = [
            [
                'mission_key' => 'exp_m1_residual_signal',
                'chapter_id' => $chapterIds['THE_RESIDUAL_ECHO'],
                'mission_type' => 'main',
                'title' => 'Trace the Residual Signal',
                'description' => 'Locate and decode the anomalous signal humming beyond Zero Horizon.',
                'objectives' => [
                    ['key' => 'obj_reach_anomaly', 'type' => 'reach_location', 'label' => 'Reach the outer breach beacon'],
                    ['key' => 'obj_investigate_frequency', 'type' => 'investigate', 'label' => 'Scan harmonic distortion'],
                    ['key' => 'obj_solve_cipher', 'type' => 'solve_puzzle', 'label' => 'Align residual signal glyph'],
                ],
                'required_flags' => [],
                'grant_flags_on_complete' => ['exp_tc_signal_decoded'],
                'xp_reward' => 400,
                'sort_order' => 1,
            ],
            [
                'mission_key' => 'exp_m2_unrecorded_archive',
                'chapter_id' => $chapterIds['THE_HIDDEN_ERA'],
                'mission_type' => 'side',
                'title' => 'Recover Erased Cartography',
                'description' => 'Assist The Silent Cartographer by retrieving unrecorded chronological shards.',
                'objectives' => [
                    ['key' => 'obj_talk_cartographer', 'type' => 'interact', 'label' => 'Speak with The Silent Cartographer'],
                    ['key' => 'obj_collect_shards', 'type' => 'collect', 'label' => 'Collect 3 Unrecorded Map Shards', 'target' => 3],
                    ['key' => 'obj_deliver_charts', 'type' => 'deliver', 'label' => 'Deliver shards to archive plinth'],
                ],
                'required_flags' => ['exp_tc_signal_decoded'],
                'grant_flags_on_complete' => ['exp_tc_hidden_era_verified'],
                'xp_reward' => 300,
                'sort_order' => 2,
            ],
            [
                'mission_key' => 'exp_m3_clockwork_breach',
                'chapter_id' => $chapterIds['THE_LAST_PARADOX'],
                'mission_type' => 'optional',
                'title' => 'Paradox Conduit Trial',
                'description' => 'Survive harmonic surges inside the fractured clock tower arena.',
                'objectives' => [
                    ['key' => 'obj_survive_surge', 'type' => 'survive', 'label' => 'Endure 60s temporal surge'],
                    ['key' => 'obj_defeat_sentinels', 'type' => 'defeat', 'label' => 'Defeat Paradox Echo constructs'],
                    ['key' => 'obj_activate_seal', 'type' => 'activate', 'label' => 'Stabilize outer seal'],
                ],
                'required_flags' => ['exp_tc_entered_city'],
                'grant_flags_on_complete' => ['exp_tc_paradox_trial_cleared'],
                'xp_reward' => 500,
                'sort_order' => 3,
            ],
        ];

        foreach ($missions as $m) {
            ExpansionMission::updateOrCreate(
                ['mission_key' => $m['mission_key']],
                array_merge($m, [
                    'module_id' => $module->id,
                    'world_id' => $world->id,
                    'reward_payload' => ['xp' => $m['xp_reward']],
                    'is_replayable' => true,
                    'status' => 'in_development',
                    'localization_keys' => [
                        'title' => "exp.mission.{$m['mission_key']}.title",
                        'description' => "exp.mission.{$m['mission_key']}.description",
                    ],
                ])
            );
        }

        // Reusable Entities (NPCs, Boss, Puzzles, Collectibles, Achievements)
        $entities = [
            // 5 Expansion Characters (voice-ready metadata, zero fake audio files)
            ['npc', 'the_timekeeper', 'THE TIMEKEEPER', 'An ancient guardian who remembers every timeline.', [
                'role' => 'Ancient Chronology Guardian', 'timeline' => 'Zero Chronology', 'portrait_ref' => '/assets/aervyn-logo.png',
                'dialogue_tree_key' => 'dlg_timekeeper_intro', 'story_flags' => ['exp_tc_met_timekeeper'],
            ], ['voice_pipeline_ready' => true, 'audio_asset_status' => 'pending_recording']],
            ['npc', 'the_silent_cartographer', 'THE SILENT CARTOGRAPHER', 'A mysterious explorer who maps impossible worlds.', [
                'role' => 'Dimensional Navigator', 'timeline' => 'Unrecorded Eras', 'portrait_ref' => '/assets/aervyn-logo.png',
                'dialogue_tree_key' => 'dlg_cartographer_maps', 'story_flags' => ['exp_tc_met_cartographer'],
            ], ['voice_pipeline_ready' => true, 'audio_asset_status' => 'pending_recording']],
            ['npc', 'the_memory_warden', 'THE MEMORY WARDEN', 'Protects memories erased from recorded history.', [
                'role' => 'Vault Custodian', 'timeline' => 'Forgotten Epoch', 'portrait_ref' => '/assets/aervyn-logo.png',
                'dialogue_tree_key' => 'dlg_memory_warden', 'story_flags' => ['exp_tc_met_warden'],
            ], ['voice_pipeline_ready' => true, 'audio_asset_status' => 'pending_recording']],
            ['npc', 'the_paradox_child', 'THE PARADOX CHILD', 'A mysterious being whose existence defies causal law.', [
                'role' => 'Living Anomaly', 'timeline' => 'Undefined', 'portrait_ref' => '/assets/aervyn-logo.png',
                'dialogue_tree_key' => 'dlg_paradox_child', 'story_flags' => ['exp_tc_met_paradox_child'],
            ], ['voice_pipeline_ready' => true, 'audio_asset_status' => 'pending_recording']],
            ['npc', 'the_last_observer', 'THE LAST OBSERVER', 'A figure who may hold the true origin of AERVYN.', [
                'role' => 'Network Architect Witness', 'timeline' => 'Outside Time', 'portrait_ref' => '/assets/aervyn-logo.png',
                'dialogue_tree_key' => 'dlg_last_observer', 'story_flags' => ['exp_tc_met_observer'],
            ], ['voice_pipeline_ready' => true, 'audio_asset_status' => 'pending_recording']],

            // Branching Dialogue Framework Entry
            ['dialogue', 'dlg_timekeeper_intro', 'Timekeeper Opening Exchange', 'Voice-ready branching dialogue tree respecting expansion flags.', [
                'npc_key' => 'the_timekeeper',
                'localization_prefix' => 'exp.dlg.timekeeper',
                'branches' => [
                    ['id' => 'greet', 'condition_flag' => null, 'text' => 'Beyond the repaired stream, an older clock still turns.', 'consequence_flag' => 'exp_tc_met_timekeeper'],
                    ['id' => 'ask_city', 'condition_flag' => 'exp_tc_met_timekeeper', 'text' => 'The Timeless City remembers eras even The Chronarch forgot.', 'consequence_flag' => 'exp_tc_knows_city_lore'],
                ],
                'repeatable' => true,
            ], ['subtitle_supported' => true, 'skippable' => true]],

            // Cutscene Framework Entry
            ['cutscene', 'exp_cs_timeless_arrival', 'Arrival at The Timeless City (Blueprint)', 'Modular camera/dialogue/VFX descriptor referencing externalized scene data.', [
                'implementation_stage' => 'framework_definition',
                'camera_track' => ['mode' => 'pan_orbital', 'duration_sec' => 6.0],
                'grants_flag' => 'exp_tc_entered_city',
                'skippable' => true,
                'replayable' => true,
            ], null],

            // Reusable Enemy Definition
            ['enemy', 'paradox_echo_stalker', 'Paradox Echo Stalker', 'Data-driven enemy archetype for The Timeless City.', [
                'health' => 135, 'damage' => 24, 'speed' => 4.3, 'detection_range' => 11.0, 'attack_range' => 2.5,
                'weakness' => 'time_pulse', 'resistance' => 'physical', 'xp_reward' => 45,
                'implementation_stage' => 'framework_definition',
            ], null],

            // Potential Boss Blueprint: THE PARADOX WARDEN
            ['boss', 'the_paradox_warden', 'THE PARADOX WARDEN', 'Multi-phase temporal guardian created to prevent impossible timelines from colliding.', [
                'max_health' => 1500,
                'phases' => [
                    ['phase' => 1, 'hp_threshold' => 1.0, 'pattern' => 'harmonic_lance', 'hazard' => 'clock_floor_shift'],
                    ['phase' => 2, 'hp_threshold' => 0.6, 'pattern' => 'split_timeline_clones', 'hazard' => 'temporal_river_surge'],
                    ['phase' => 3, 'hp_threshold' => 0.25, 'pattern' => 'causality_collapse', 'hazard' => 'arena_gravity_inversion'],
                ],
                'grants_flag_on_defeat' => 'exp_tc_paradox_warden_defeated',
                'implementation_stage' => 'framework_only',
            ], ['voice_pipeline_ready' => true]],

            // Server-Validated Puzzle Framework Entry
            ['puzzle', 'exp_puz_chrono_cipher', 'Residual Signal Harmonic Cipher', 'Server-validated sequence puzzle inside Chapter 1.', [
                'puzzle_type' => 'time_sequence',
                'difficulty' => 'standard',
                'solution_hash' => hash('sha256', 'ECHO-3-1-4'),
                'mission_key' => 'exp_m1_residual_signal',
                'xp_reward' => 150,
            ], null],

            // Collectible Categories Framework Entries
            ['collectible', 'exp_col_lost_page_01', 'Lost Timeline Page I', 'First recovered fragment outside recorded history.', [
                'category' => 'lost_timeline_pages', 'world_key' => 'timeless_city', 'xp_reward' => 75, 'lore_key' => 'lore_tc_page_1',
            ], null],
            ['collectible', 'exp_col_echo_crystal_01', 'Echo Crystal Alpha', 'Resonant crystal from The Timeless City.', [
                'category' => 'echo_crystals', 'world_key' => 'timeless_city', 'xp_reward' => 75, 'lore_key' => 'lore_tc_crystal_1',
            ], null],

            // Backend-Validated Achievement Blueprints
            ['achievement', 'exp_ach_timeless_city', 'Enter the Timeless City', 'Cross into The Timeless City outside normal chronology.', [
                'condition_type' => 'story_flag', 'required_flag' => 'exp_tc_entered_city', 'xp_reward' => 150,
            ], null],
            ['achievement', 'exp_ach_paradox_warden', 'Defeat the Paradox Warden', 'Overcome The Paradox Warden in Chapter 5.', [
                'condition_type' => 'story_flag', 'required_flag' => 'exp_tc_paradox_warden_defeated', 'xp_reward' => 350,
            ], null],
            ['achievement', 'exp_ach_expansion_complete', 'Complete the Expansion', 'Finish all 6 chapters of AERVYN: ECHOES BEYOND TIME.', [
                'condition_type' => 'story_flag', 'required_flag' => 'exp_tc_expansion_complete', 'xp_reward' => 500,
            ], null],
        ];

        foreach ($entities as [$type, $key, $title, $desc, $cfg, $voice]) {
            ExpansionEntity::updateOrCreate(
                ['entity_type' => $type, 'entity_key' => $key],
                [
                    'module_id' => $module->id,
                    'world_id' => $world->id,
                    'title' => $title,
                    'description' => $desc,
                    'config_payload' => $cfg,
                    'voice_ready_refs' => $voice,
                    'localization_keys' => [
                        'title' => "exp.{$type}.{$key}.title",
                        'description' => "exp.{$type}.{$key}.description",
                    ],
                    'status' => 'in_development',
                ]
            );
        }
    }
}
