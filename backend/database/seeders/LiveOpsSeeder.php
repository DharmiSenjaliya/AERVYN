<?php

namespace Database\Seeders;

use App\Models\Achievement;
use App\Models\EventNotification;
use App\Models\EventReward;
use App\Models\LiveEvent;
use App\Models\LiveEventChallenge;
use App\Models\LiveEventShopItem;
use App\Models\LiveEventTemplate;
use App\Models\LiveSeason;
use App\Models\LiveSeasonLevel;
use Illuminate\Database\Seeder;

class LiveOpsSeeder extends Seeder
{
    public function run(): void
    {
        $nowUtc = now('UTC');

        // 1. Seasonal Event: THE CHRONO ECLIPSE (Original AERVYN Live Event)
        $seasonal = LiveEvent::updateOrCreate(
            ['slug' => 'the-chrono-eclipse'],
            [
                'name' => 'THE CHRONO ECLIPSE',
                'description' => 'Unstable temporal echoes surge across Lost Kingdom, Broken Present, and Fractured Future. Stabilize anomalies and claim deterministic Chrono Tokens without altering the core campaign.',
                'type' => 'seasonal',
                'status' => 'active',
                'starts_at' => $nowUtc->copy()->subHours(2),
                'ends_at' => $nowUtc->copy()->addDays(14),
                'reset_period' => 'none',
                'theme_color' => '#A855F7',
                'banner_url' => '/assets/screenshots/world-3-fractured-future.png',
                'icon' => 'eclipse',
                'rules' => [
                    'Live Ops objectives remain completely optional for solo story explorers.',
                    'All challenge claims and Chrono Token exchanges validate deterministically on UTC server time.',
                    'Zero loot boxes or randomized rewards.',
                ],
                'modifiers' => [
                    'double_xp' => false,
                    'chrono_energy_boost' => true,
                    'enemy_surge' => false,
                ],
            ]
        );

        $seasonalChallenges = [
            [
                'title' => 'Stabilize 3 Temporal Anomalies',
                'description' => 'Defeat anomalous hostile guardians across any timeline.',
                'category' => 'combat',
                'objective_type' => 'KILL',
                'difficulty' => 'normal',
                'target_count' => 3,
                'points_reward' => 120,
                'xp_reward' => 200,
                'token_reward' => 60,
                'display_order' => 1,
            ],
            [
                'title' => 'Gather 2 Temporal Echo Relics',
                'description' => 'Recover world collectibles hidden throughout the timelines.',
                'category' => 'collection',
                'objective_type' => 'COLLECT',
                'difficulty' => 'easy',
                'target_count' => 2,
                'points_reward' => 90,
                'xp_reward' => 150,
                'token_reward' => 50,
                'display_order' => 2,
            ],
            [
                'title' => 'Uncover Hidden Horizon Sanctum',
                'description' => 'Discover a secret temporal node in any world.',
                'category' => 'exploration',
                'objective_type' => 'DISCOVER_LOCATION',
                'difficulty' => 'normal',
                'target_count' => 1,
                'points_reward' => 110,
                'xp_reward' => 175,
                'token_reward' => 55,
                'display_order' => 3,
            ],
            [
                'title' => 'Surge the Chronarch Eclipse',
                'description' => 'Defeat the Chronarch boss encounter during The Chrono Eclipse.',
                'category' => 'survival',
                'objective_type' => 'DEFEAT_BOSS',
                'difficulty' => 'expert',
                'target_count' => 1,
                'points_reward' => 300,
                'xp_reward' => 450,
                'token_reward' => 140,
                'display_order' => 4,
            ],
        ];

        foreach ($seasonalChallenges as $sc) {
            LiveEventChallenge::firstOrCreate(
                ['event_id' => $seasonal->id, 'title' => $sc['title']],
                array_merge($sc, ['is_active' => true])
            );
        }

        // 2. Daily Challenge Rotation Event
        $daily = LiveEvent::updateOrCreate(
            ['slug' => 'daily-temporal-directives'],
            [
                'name' => 'DAILY TEMPORAL DIRECTIVES',
                'description' => 'Concise daily field directives refreshed each UTC day. Earn steady Chrono Tokens and XP.',
                'type' => 'daily',
                'status' => 'active',
                'starts_at' => $nowUtc->copy()->startOfDay(),
                'ends_at' => $nowUtc->copy()->addDays(30)->endOfDay(),
                'reset_period' => 'daily',
                'theme_color' => '#00D9FF',
                'banner_url' => '/assets/screenshots/world-1-lost-kingdom.png',
                'icon' => 'zap',
                'rules' => ['Resets daily at 00:00 UTC. Historical completion records remain preserved.'],
                'modifiers' => ['double_xp' => false, 'chrono_energy_boost' => false],
            ]
        );

        $dailyChallenges = [
            [
                'title' => 'Daily Field Combat: Neutralize 5 Hostiles',
                'description' => 'Defeat 5 enemies across Worlds 1–4.',
                'category' => 'combat',
                'objective_type' => 'KILL',
                'difficulty' => 'easy',
                'target_count' => 5,
                'points_reward' => 60,
                'xp_reward' => 100,
                'token_reward' => 35,
                'display_order' => 1,
            ],
            [
                'title' => 'Daily Chrono Mastery: Channel Time Pulse',
                'description' => 'Activate Chrono Abilities 5 times in active combat or exploration.',
                'category' => 'story',
                'objective_type' => 'USE_ABILITY',
                'difficulty' => 'easy',
                'target_count' => 5,
                'points_reward' => 50,
                'xp_reward' => 90,
                'token_reward' => 30,
                'display_order' => 2,
            ],
            [
                'title' => 'Daily Mechanism Calibration',
                'description' => 'Align a Chrono Mechanism or Phase Prism puzzle cleanly.',
                'category' => 'puzzle',
                'objective_type' => 'COMPLETE_PUZZLE',
                'difficulty' => 'normal',
                'target_count' => 1,
                'points_reward' => 80,
                'xp_reward' => 120,
                'token_reward' => 45,
                'display_order' => 3,
            ],
        ];

        foreach ($dailyChallenges as $dc) {
            LiveEventChallenge::firstOrCreate(
                ['event_id' => $daily->id, 'title' => $dc['title']],
                array_merge($dc, ['is_active' => true])
            );
        }

        // 3. Weekly Vanguard Event
        $weekly = LiveEvent::updateOrCreate(
            ['slug' => 'continuum-vanguard-trials'],
            [
                'name' => 'CONTINUUM VANGUARD TRIALS',
                'description' => 'High-yield weekly endurance directives across side quests, relics, and speed challenges.',
                'type' => 'weekly',
                'status' => 'active',
                'starts_at' => $nowUtc->copy()->startOfWeek(),
                'ends_at' => $nowUtc->copy()->addWeeks(4)->endOfWeek(),
                'reset_period' => 'weekly',
                'theme_color' => '#F5B942',
                'banner_url' => '/assets/screenshots/world-2-broken-present.png',
                'icon' => 'trophy',
                'rules' => ['Resets weekly every Monday 00:00 UTC.'],
                'modifiers' => ['double_xp' => false],
            ]
        );

        $weeklyChallenges = [
            [
                'title' => 'Weekly Vanguard: Complete 2 Side Missions',
                'description' => 'Assist NPCs and resolve optional timeline missions across worlds.',
                'category' => 'story',
                'objective_type' => 'COMPLETE_SIDE_MISSION',
                'difficulty' => 'normal',
                'target_count' => 2,
                'points_reward' => 150,
                'xp_reward' => 250,
                'token_reward' => 80,
                'display_order' => 1,
            ],
            [
                'title' => 'Weekly Time Trial: Clear Ranked Challenge',
                'description' => 'Submit a verified speed or combat trial score.',
                'category' => 'time',
                'objective_type' => 'COMPLETE_TIME_TRIAL',
                'difficulty' => 'hard',
                'target_count' => 1,
                'time_limit_seconds' => 300,
                'points_reward' => 180,
                'xp_reward' => 300,
                'token_reward' => 95,
                'display_order' => 2,
            ],
        ];

        foreach ($weeklyChallenges as $wc) {
            LiveEventChallenge::firstOrCreate(
                ['event_id' => $weekly->id, 'title' => $wc['title']],
                array_merge($wc, ['is_active' => true])
            );
        }

        // 4. Deterministic Chrono Token Vault Rewards (100 / 250 / 500 Tokens — Zero RNG / Zero Loot Boxes)
        $vaultRewards = [
            [
                'event_id' => $seasonal->id,
                'reward_code' => 'badge_eclipse_sentinel',
                'name' => 'Eclipse Sentinel Emblem',
                'description' => 'Deterministic Chrono Token exchange granting the Eclipse Sentinel profile badge + 100 XP.',
                'reward_type' => 'badge',
                'xp_amount' => 100,
                'token_amount' => 0,
                'token_cost' => 100,
                'payload' => ['badge_id' => 'badge_eclipse_sentinel', 'color' => '#00D9FF'],
                'is_active' => true,
            ],
            [
                'event_id' => $seasonal->id,
                'reward_code' => 'title_chrono_weaver',
                'name' => 'Title: Chrono Eclipse Weaver',
                'description' => 'Unlock and equip the prestigious Chrono Eclipse Weaver operative title.',
                'reward_type' => 'title',
                'xp_amount' => 150,
                'token_amount' => 0,
                'token_cost' => 250,
                'payload' => ['title' => 'Chrono Eclipse Weaver'],
                'is_active' => true,
            ],
            [
                'event_id' => $seasonal->id,
                'reward_code' => 'frame_prismatic_horizon',
                'name' => 'Cosmetic Frame: Prismatic Horizon',
                'description' => 'Equip an ethereal violet-gold anomaly profile border around your explorer avatar.',
                'reward_type' => 'profile_frame',
                'xp_amount' => 250,
                'token_amount' => 0,
                'token_cost' => 500,
                'payload' => ['frame_id' => 'frame_prismatic_horizon', 'color' => '#F5B942'],
                'is_active' => true,
            ],
        ];

        foreach ($vaultRewards as $vr) {
            EventReward::updateOrCreate(
                ['reward_code' => $vr['reward_code']],
                $vr
            );
        }

        // 5. Event-Specific Achievements
        $eventAchievements = [
            [
                'id' => 'chrono_eclipse_participant',
                'title' => 'Chrono Eclipse Participant',
                'description' => 'Claim your first reward during The Chrono Eclipse seasonal event.',
                'category' => 'live_ops',
                'icon' => 'Sparkles',
                'condition_type' => 'live_event_claim',
                'condition_target' => 'the-chrono-eclipse',
                'xp_reward' => 100,
            ],
            [
                'id' => 'chrono_eclipse_master',
                'title' => 'Chrono Eclipse Master',
                'description' => 'Complete and claim every objective of The Chrono Eclipse seasonal event.',
                'category' => 'live_ops',
                'icon' => 'Crown',
                'condition_type' => 'live_event_master',
                'condition_target' => 'the-chrono-eclipse',
                'xp_reward' => 400,
            ],
            [
                'id' => 'temporal_explorer_live',
                'title' => 'Temporal Explorer',
                'description' => 'Complete your first optional Live Ops field directive.',
                'category' => 'live_ops',
                'icon' => 'Compass',
                'condition_type' => 'live_ops_any',
                'condition_target' => '1',
                'xp_reward' => 100,
            ],
            [
                'id' => 'anomaly_hunter_live',
                'title' => 'Anomaly Hunter',
                'description' => 'Claim 3 Live Ops challenge rewards across Daily, Weekly, or Seasonal rotations.',
                'category' => 'live_ops',
                'icon' => 'Zap',
                'condition_type' => 'live_ops_count',
                'condition_target' => '3',
                'xp_reward' => 250,
            ],
            [
                'id' => 'time_trialist_live',
                'title' => 'Time Trialist',
                'description' => 'Set an official time-trial benchmark in a Continuum Challenge.',
                'category' => 'live_ops',
                'icon' => 'Timer',
                'condition_type' => 'live_ops_trial',
                'condition_target' => '1',
                'xp_reward' => 200,
            ],
        ];

        foreach ($eventAchievements as $ea) {
            Achievement::updateOrCreate(['id' => $ea['id']], $ea);
        }

        // 6. Seed one clean broadcast announcement if none exist
        if (EventNotification::where('event_id', $seasonal->id)->whereNull('user_id')->count() === 0) {
            EventNotification::create([
                'user_id' => null,
                'event_id' => $seasonal->id,
                'type' => 'event_started',
                'title' => 'THE CHRONO ECLIPSE HAS BEGUN',
                'message' => 'Optional seasonal directives, Chrono Token Vault rewards, and event rankings are live now.',
                'created_at' => $nowUtc,
            ]);
        }

        // 7. Seed Upcoming Scheduled Special Event (for UPCOMING hub & scheduler)
        $upcoming = LiveEvent::updateOrCreate(
            ['slug' => 'the-rift-calibration'],
            [
                'name' => 'THE RIFT CALIBRATION',
                'description' => 'Upcoming time-limited temporal calibration directive across Puzzle & Time Trial sectors.',
                'type' => 'time_limited',
                'status' => 'scheduled',
                'starts_at' => $nowUtc->copy()->addDays(1),
                'ends_at' => $nowUtc->copy()->addDays(8),
                'reset_period' => 'none',
                'replay_policy' => 'one_time',
                'theme_color' => '#00D9FF',
                'banner_url' => '/assets/screenshots/world-final-last-timeline.png',
                'icon' => 'clock',
                'rules' => ['Activates automatically at scheduled UTC start timestamp.'],
                'modifiers' => ['double_xp' => true],
            ]
        );
        LiveEventChallenge::firstOrCreate(
            ['event_id' => $upcoming->id, 'title' => 'Calibrate 2 Horizon Prisms'],
            [
                'description' => 'Complete 2 puzzle mechanisms cleanly during calibration.',
                'category' => 'puzzle',
                'objective_type' => 'COMPLETE_PUZZLE',
                'difficulty' => 'normal',
                'target_count' => 2,
                'points_reward' => 150,
                'xp_reward' => 250,
                'token_reward' => 75,
                'is_active' => true,
            ]
        );

        // 8. Seed 8 Reusable Event Templates
        $templates = [
            ['slug' => 'tpl-exploration', 'name' => 'Exploration Anomaly Sweep', 'category' => 'exploration', 'description' => 'Discover hidden rooms, locations, and anomalies across timelines.', 'default_event_type' => 'special', 'default_challenges' => [['title' => 'Uncover Secret Anomaly', 'objective_type' => 'DISCOVER_LOCATION', 'target_count' => 2, 'difficulty' => 'normal']]],
            ['slug' => 'tpl-combat', 'name' => 'Combat Vanguard Surge', 'category' => 'combat', 'description' => 'Defeat hostiles, elites, and boss guardians.', 'default_event_type' => 'weekly', 'default_challenges' => [['title' => 'Neutralize Temporal Hostiles', 'objective_type' => 'KILL', 'target_count' => 10, 'difficulty' => 'normal']]],
            ['slug' => 'tpl-puzzle', 'name' => 'Temporal Logic Protocol', 'category' => 'puzzle', 'description' => 'Solve alignment mechanisms and phase prism chains.', 'default_event_type' => 'challenge_event', 'default_challenges' => [['title' => 'Complete Alignment Puzzles', 'objective_type' => 'COMPLETE_PUZZLE', 'target_count' => 2, 'difficulty' => 'hard']]],
            ['slug' => 'tpl-time-trial', 'name' => 'Horizon Speed Trial', 'category' => 'time_trial', 'description' => 'Clear missions and trials under strict time limits.', 'default_event_type' => 'time_limited', 'default_challenges' => [['title' => 'Clear Speedrun Benchmark', 'objective_type' => 'COMPLETE_TIME_TRIAL', 'target_count' => 1, 'difficulty' => 'hard']]],
            ['slug' => 'tpl-collection', 'name' => 'Relic Reclamation', 'category' => 'collection', 'description' => 'Gather Chrono Shards, Memory Fragments, and Ancient Relics.', 'default_event_type' => 'daily', 'default_challenges' => [['title' => 'Collect Temporal Relics', 'objective_type' => 'COLLECT', 'target_count' => 3, 'difficulty' => 'easy']]],
            ['slug' => 'tpl-survival', 'name' => 'Zero-Death Endurance', 'category' => 'survival', 'description' => 'Survive temporal distortions cleanly without falling.', 'default_event_type' => 'special', 'default_challenges' => [['title' => 'Survive Timeline Breach', 'objective_type' => 'SURVIVE', 'target_count' => 1, 'difficulty' => 'hard']]],
            ['slug' => 'tpl-ability', 'name' => 'Chrono Conduit Mastery', 'category' => 'ability', 'description' => 'Channel Time Pulse, Temporal Slow, Dash, Freeze & Reveal.', 'default_event_type' => 'daily', 'default_challenges' => [['title' => 'Activate Chrono Abilities', 'objective_type' => 'USE_ABILITY', 'target_count' => 8, 'difficulty' => 'easy']]],
            ['slug' => 'tpl-story', 'name' => 'Echoes Archive Spotlight', 'category' => 'story', 'description' => 'Complete focused story & side mission threads.', 'default_event_type' => 'story_event', 'default_challenges' => [['title' => 'Resolve Timeline Mission', 'objective_type' => 'COMPLETE_SIDE_MISSION', 'target_count' => 1, 'difficulty' => 'normal']]],
        ];
        foreach ($templates as $tpl) {
            LiveEventTemplate::updateOrCreate(['slug' => $tpl['slug']], array_merge($tpl, ['is_active' => true]));
        }

        // 9. Seed Active Seasonal Progression Track: Season 1 — Convergence of Echoes (Free Deterministic Levels 1–10)
        $season = LiveSeason::updateOrCreate(
            ['slug' => 'season-1-convergence-of-echoes'],
            [
                'name' => 'Season 1: Convergence of Echoes',
                'description' => 'Complete any optional Live Ops challenges to earn Event XP, climb free Season Levels 1–10, and claim deterministic Chrono Tokens, Titles, Badges, and Profile Frames.',
                'banner_url' => '/assets/screenshots/world-3-fractured-future.png',
                'starts_at' => $nowUtc->copy()->subDays(2),
                'ends_at' => $nowUtc->copy()->addDays(28),
                'status' => 'active',
                'max_level' => 10,
                'xp_per_level' => 150,
                'featured_achievements' => ['chrono_eclipse_participant', 'chrono_eclipse_master', 'temporal_explorer_live'],
                'is_immutable' => false,
            ]
        );

        $levelDefs = [
            1 => ['name' => 'Initiate Welcome Bonus', 'type' => 'chrono_tokens', 'tokens' => 25, 'xp' => 50, 'payload' => []],
            2 => ['name' => 'Rift Walker Badge', 'type' => 'badge', 'tokens' => 40, 'xp' => 75, 'payload' => ['badge_id' => 'season_1_rift_walker']],
            3 => ['name' => 'Chrono Cache (50 Tokens)', 'type' => 'chrono_tokens', 'tokens' => 50, 'xp' => 100, 'payload' => []],
            4 => ['name' => 'Title: Echo Seeker', 'type' => 'title', 'tokens' => 30, 'xp' => 100, 'payload' => ['title' => 'Echo Seeker']],
            5 => ['name' => 'Stellar Conduit Frame', 'type' => 'profile_frame', 'tokens' => 60, 'xp' => 125, 'payload' => ['frame_id' => 'frame_stellar_conduit']],
            6 => ['name' => 'Relay Fragment Relic', 'type' => 'collectible', 'tokens' => 50, 'xp' => 125, 'payload' => ['collectible_id' => 's1_relay_fragment']],
            7 => ['name' => 'Title: Anomaly Sentinel', 'type' => 'title', 'tokens' => 65, 'xp' => 150, 'payload' => ['title' => 'Anomaly Sentinel']],
            8 => ['name' => 'Chrono Reserve (100 Tokens)', 'type' => 'chrono_tokens', 'tokens' => 100, 'xp' => 150, 'payload' => []],
            9 => ['name' => 'Spectral Aura Theme', 'type' => 'cosmetic', 'tokens' => 80, 'xp' => 200, 'payload' => ['cosmetic_id' => 'spectral_aura_cyan']],
            10 => ['name' => 'Grand Master Frame & Title', 'type' => 'profile_frame', 'tokens' => 150, 'xp' => 300, 'payload' => ['frame_id' => 'frame_convergence_master', 'title' => 'Convergence Sovereign']],
        ];
        foreach ($levelDefs as $lvl => $def) {
            LiveSeasonLevel::updateOrCreate(
                ['season_id' => $season->id, 'level' => $lvl],
                [
                    'xp_required' => ($lvl - 1) * 150,
                    'reward_name' => $def['name'],
                    'reward_type' => $def['type'],
                    'token_amount' => $def['tokens'],
                    'xp_bonus' => $def['xp'],
                    'payload' => $def['payload'],
                ]
            );
        }

        // 10. Seed Deterministic Event Shop Catalog (Zero Loot Boxes / Fixed Exact Token Costs)
        $shopItems = [
            ['item_code' => 'shop_badge_eclipse_watch', 'name' => 'Badge: Eclipse Watcher', 'description' => 'Fixed token exchange unlocking the Eclipse Watcher emblem.', 'category' => 'badges', 'reward_type' => 'badge', 'token_cost' => 100, 'payload' => ['badge_id' => 'eclipse_watch']],
            ['item_code' => 'shop_title_continuum_scribe', 'name' => 'Title: Continuum Scribe', 'description' => 'Equip the Continuum Scribe operative title on profile & leaderboards.', 'category' => 'titles', 'reward_type' => 'title', 'token_cost' => 200, 'payload' => ['title' => 'Continuum Scribe']],
            ['item_code' => 'shop_frame_temporal_gold', 'name' => 'Temporal Explorer Frame', 'description' => 'Signature gold-cyan horizon profile border.', 'category' => 'profile', 'reward_type' => 'profile_frame', 'token_cost' => 250, 'payload' => ['frame_id' => 'frame_temporal_gold']],
            ['item_code' => 'shop_cosmetic_violet_wake', 'name' => 'Cosmetic: Violet Rift Wake', 'description' => 'Custom violet particle trail theme saved to your explorer inventory.', 'category' => 'cosmetics', 'reward_type' => 'cosmetic', 'token_cost' => 350, 'payload' => ['cosmetic_id' => 'violet_rift_wake']],
            ['item_code' => 'shop_collectible_zero_shard', 'name' => 'Special Relic: Zero Horizon Shard', 'description' => 'Commemorative seasonal artifact stored directly in your inventory.', 'category' => 'collectibles', 'reward_type' => 'collectible', 'token_cost' => 300, 'payload' => ['collectible_id' => 'zero_horizon_shard']],
            ['item_code' => 'shop_special_chrono_emblem', 'name' => 'AERVYN Vanguard Seal', 'description' => 'Collectors seal commemorating participation in Season 1.', 'category' => 'special', 'reward_type' => 'special', 'token_cost' => 500, 'payload' => ['seal_id' => 'vanguard_s1']],
        ];
        foreach ($shopItems as $si) {
            LiveEventShopItem::updateOrCreate(
                ['item_code' => $si['item_code']],
                array_merge($si, ['event_id' => $seasonal->id, 'is_published' => true, 'is_active' => true])
            );
        }
    }
}
