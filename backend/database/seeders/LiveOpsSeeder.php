<?php

namespace Database\Seeders;

use App\Models\Achievement;
use App\Models\EventNotification;
use App\Models\EventReward;
use App\Models\LiveEvent;
use App\Models\LiveEventChallenge;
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
    }
}
