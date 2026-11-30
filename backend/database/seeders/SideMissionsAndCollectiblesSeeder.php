<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\SideMission;
use App\Models\Collectible;
use App\Models\Secret;
use App\Models\ChallengeDefinition;

class SideMissionsAndCollectiblesSeeder extends Seeder
{
    public function run(): void
    {
        // 1. SIDE MISSIONS
        $sideMissions = [
            // World 1 Side Missions
            [
                'id' => 'sm_w1_forgotten_watch',
                'world_id' => 'world_1',
                'title' => 'The Forgotten Watch',
                'description' => 'Investigate the ancient watchtower ruins at the edge of the courtyard where temporal echoes linger.',
                'type' => 'time_echo',
                'npc_source' => 'archivist_eloria',
                'objectives' => [
                    ['id' => 'obj_1', 'text' => 'Scale the northern watchtower ruins', 'type' => 'reach', 'target' => 'watchtower_ruins', 'required' => 1],
                    ['id' => 'obj_2', 'text' => 'Decipher the 3 guardian runic stones', 'type' => 'interact', 'target' => 'guardian_rune', 'required' => 3],
                    ['id' => 'obj_3', 'text' => 'Follow the golden temporal echo to the sanctum', 'type' => 'follow', 'target' => 'guardian_echo', 'required' => 1],
                    ['id' => 'obj_4', 'text' => 'Activate the watchtower temporal prism', 'type' => 'puzzle', 'target' => 'watchtower_prism', 'required' => 1]
                ],
                'prerequisites' => ['main_step' => 2],
                'story_flags' => ['completed_sm_forgotten_watch'],
                'xp_reward' => 200,
                'rewards' => ['chrono_shards' => 2, 'lore_id' => 'lore_forgotten_watch', 'title' => 'Watchkeeper'],
                'is_replayable' => true,
                'sort_order' => 1
            ],
            [
                'id' => 'sm_w1_archivist_page',
                'world_id' => 'world_1',
                'title' => "The Archivist's Missing Page",
                'description' => 'Archivist Eloria discovered that an ancient parchment describing the first rift was scattered across the courtyard.',
                'type' => 'artifact_recovery',
                'npc_source' => 'archivist_eloria',
                'objectives' => [
                    ['id' => 'obj_1', 'text' => 'Search the southern arches for Codex Fragment Alpha', 'type' => 'collect', 'target' => 'page_fragment_alpha', 'required' => 1],
                    ['id' => 'obj_2', 'text' => 'Recover Codex Fragment Beta near the mossy waterfall', 'type' => 'collect', 'target' => 'page_fragment_beta', 'required' => 1],
                    ['id' => 'obj_3', 'text' => 'Return the restored parchment to Archivist Eloria', 'type' => 'interact', 'target' => 'archivist_eloria', 'required' => 1]
                ],
                'prerequisites' => ['main_step' => 3],
                'story_flags' => ['completed_sm_archivist_page'],
                'xp_reward' => 180,
                'rewards' => ['chrono_shards' => 1, 'lore_id' => 'lore_first_rift_page', 'title' => 'Scribe of Antiquity'],
                'is_replayable' => false,
                'sort_order' => 2
            ],
            [
                'id' => 'sm_w1_echoes_beneath',
                'world_id' => 'world_1',
                'title' => 'Echoes Beneath the Ruins',
                'description' => 'Uncover the subterranean crypt beneath the castle courtyard and pacify the temporal remnant within.',
                'type' => 'puzzle',
                'npc_source' => 'ancient_crypt_entrance',
                'objectives' => [
                    ['id' => 'obj_1', 'text' => 'Unlock the concealed stone crypt grating', 'type' => 'interact', 'target' => 'crypt_grate', 'required' => 1],
                    ['id' => 'obj_2', 'text' => 'Align the 3 subterranean runic dials', 'type' => 'puzzle', 'target' => 'crypt_dial', 'required' => 3],
                    ['id' => 'obj_3', 'text' => 'Defeat the corrupted Crypt Sentinel', 'type' => 'combat', 'target' => 'crypt_sentinel', 'required' => 1],
                    ['id' => 'obj_4', 'text' => 'Retrieve the Ancient Sun Relic', 'type' => 'collect', 'target' => 'relic_ancient_sun', 'required' => 1]
                ],
                'prerequisites' => ['main_step' => 4],
                'story_flags' => ['completed_sm_echoes_beneath'],
                'xp_reward' => 250,
                'rewards' => ['chrono_shards' => 2, 'lore_id' => 'lore_crypt_secrets', 'relic_id' => 'relic_ancient_sun'],
                'is_replayable' => true,
                'sort_order' => 3
            ],
            [
                'id' => 'sm_w1_silent_garden',
                'world_id' => 'world_1',
                'title' => 'The Silent Garden',
                'description' => 'Explore the overgrown royal conservatory where time flow has ground to a complete stasis halt.',
                'type' => 'exploration',
                'npc_source' => 'garden_statue',
                'objectives' => [
                    ['id' => 'obj_1', 'text' => 'Find the hidden entrance past the collapsed colonnade', 'type' => 'reach', 'target' => 'silent_garden_gate', 'required' => 1],
                    ['id' => 'obj_2', 'text' => 'Resonate with 4 frozen crystalline blossoms', 'type' => 'interact', 'target' => 'stasis_blossom', 'required' => 4],
                    ['id' => 'obj_3', 'text' => 'Release the garden temporal lock', 'type' => 'puzzle', 'target' => 'garden_center_dais', 'required' => 1]
                ],
                'prerequisites' => ['main_step' => 5],
                'story_flags' => ['completed_sm_silent_garden'],
                'xp_reward' => 220,
                'rewards' => ['chrono_shards' => 2, 'lore_id' => 'lore_silent_garden', 'title' => 'Botanist of Time'],
                'is_replayable' => false,
                'sort_order' => 4
            ],

            // World 2 Side Missions
            [
                'id' => 'sm_w2_last_transmission',
                'world_id' => 'world_2',
                'title' => 'The Last Transmission',
                'description' => 'Triangulate a repeating encrypted distress signal echoing from the top of the flooded skyscraper.',
                'type' => 'investigation',
                'npc_source' => 'emergency_beacon_receiver',
                'objectives' => [
                    ['id' => 'obj_1', 'text' => 'Calibrate the sub-city signal dish', 'type' => 'interact', 'target' => 'signal_dish_1', 'required' => 1],
                    ['id' => 'obj_2', 'text' => 'Ascend the ruined fire escape to the radio tower', 'type' => 'reach', 'target' => 'radio_tower_peak', 'required' => 1],
                    ['id' => 'obj_3', 'text' => 'Download the encrypted civilian evacuation audio log', 'type' => 'interact', 'target' => 'transmission_terminal', 'required' => 1]
                ],
                'prerequisites' => ['main_step' => 2],
                'story_flags' => ['completed_sm_last_transmission'],
                'xp_reward' => 210,
                'rewards' => ['chrono_shards' => 2, 'lore_id' => 'lore_last_transmission', 'title' => 'Signal Tracker'],
                'is_replayable' => true,
                'sort_order' => 5
            ],
            [
                'id' => 'sm_w2_ghosts_lab',
                'world_id' => 'world_2',
                'title' => 'Ghosts of the Lab',
                'description' => 'Infiltrate Section 4 of the subterranean research facility to retrieve Dr. Catherine Hayes quantum research logs.',
                'type' => 'lore',
                'npc_source' => 'survivor_kael',
                'objectives' => [
                    ['id' => 'obj_1', 'text' => 'Bypass Section 4 security laser grid', 'type' => 'puzzle', 'target' => 'laser_grid_console', 'required' => 1],
                    ['id' => 'obj_2', 'text' => 'Defeat the 2 rogue security drones guarding the archive', 'type' => 'combat', 'target' => 'security_drone_rogue', 'required' => 2],
                    ['id' => 'obj_3', 'text' => 'Extract Dr. Hayes quantum core drive', 'type' => 'collect', 'target' => 'hayes_core_drive', 'required' => 1]
                ],
                'prerequisites' => ['main_step' => 3],
                'story_flags' => ['completed_sm_ghosts_lab'],
                'xp_reward' => 240,
                'rewards' => ['chrono_shards' => 2, 'lore_id' => 'lore_ghosts_of_the_lab', 'title' => 'Quantum Hacker'],
                'is_replayable' => false,
                'sort_order' => 6
            ],
            [
                'id' => 'sm_w2_lost_survivor',
                'world_id' => 'world_2',
                'title' => 'The Lost Survivor',
                'description' => 'Locate Technician Marcus trapped inside an isolated temporal dilation bubble in the collapsed subway tunnel.',
                'type' => 'rescue',
                'npc_source' => 'subway_distress_radio',
                'objectives' => [
                    ['id' => 'obj_1', 'text' => 'Navigate past the electrified subway tracks', 'type' => 'reach', 'target' => 'subway_sector_b', 'required' => 1],
                    ['id' => 'obj_2', 'text' => 'Stabilize 3 localized temporal resonance anchors', 'type' => 'puzzle', 'target' => 'dilation_anchor', 'required' => 3],
                    ['id' => 'obj_3', 'text' => 'Extract Marcus to the safety of the overland shelter', 'type' => 'interact', 'target' => 'technician_marcus', 'required' => 1]
                ],
                'prerequisites' => ['main_step' => 4],
                'story_flags' => ['completed_sm_lost_survivor'],
                'xp_reward' => 260,
                'rewards' => ['chrono_shards' => 2, 'lore_id' => 'lore_subway_survivor', 'title' => 'Lifesaver of 2048'],
                'is_replayable' => false,
                'sort_order' => 7
            ],
            [
                'id' => 'sm_w2_broken_timeline',
                'world_id' => 'world_2',
                'title' => 'Broken Timeline',
                'description' => 'A severe localized timeline fracture threatens to erase the central plaza. Stabilize the nodes before the anomaly collapses.',
                'type' => 'anomaly_stabilization',
                'npc_source' => 'survivor_kael',
                'objectives' => [
                    ['id' => 'obj_1', 'text' => 'Locate 3 unstable temporal fracture nodes in the plaza', 'type' => 'reach', 'target' => 'fracture_node', 'required' => 3],
                    ['id' => 'obj_2', 'text' => 'Channel Chrono energy to seal each rift', 'type' => 'interact', 'target' => 'rift_seal', 'required' => 3],
                    ['id' => 'obj_3', 'text' => 'Eliminate the Chrono Stalker drawn to the anomaly', 'type' => 'combat', 'target' => 'chrono_stalker', 'required' => 1]
                ],
                'prerequisites' => ['main_step' => 5],
                'story_flags' => ['completed_sm_broken_timeline'],
                'xp_reward' => 280,
                'rewards' => ['chrono_shards' => 3, 'lore_id' => 'lore_broken_timeline_rift', 'title' => 'Rift Weaver'],
                'is_replayable' => true,
                'sort_order' => 8
            ],

            // World 3 Side Missions
            [
                'id' => 'sm_w3_last_observer',
                'world_id' => 'world_3',
                'title' => 'The Last Observer',
                'description' => 'Reach the abandoned deep-sky observation post perched atop the highest floating island shard.',
                'type' => 'investigation',
                'npc_source' => 'witness_orion',
                'objectives' => [
                    ['id' => 'obj_1', 'text' => 'Cross the high-altitude gravity slipstream', 'type' => 'reach', 'target' => 'observation_sky_island', 'required' => 1],
                    ['id' => 'obj_2', 'text' => 'Activate the celestial orbital telescope', 'type' => 'puzzle', 'target' => 'orbital_telescope', 'required' => 1],
                    ['id' => 'obj_3', 'text' => 'Download Orion’s final cosmological prediction record', 'type' => 'collect', 'target' => 'record_cosmic_collapse', 'required' => 1]
                ],
                'prerequisites' => ['main_step' => 2],
                'story_flags' => ['completed_sm_last_observer'],
                'xp_reward' => 250,
                'rewards' => ['chrono_shards' => 2, 'lore_id' => 'lore_last_observer', 'title' => 'Watcher of the End'],
                'is_replayable' => true,
                'sort_order' => 9
            ],
            [
                'id' => 'sm_w3_shards_tomorrow',
                'world_id' => 'world_3',
                'title' => 'Shards of Tomorrow',
                'description' => 'Recover 3 unstable quantum-phase shards scattered throughout the floating perimeter asteroid field.',
                'type' => 'exploration',
                'npc_source' => 'witness_orion',
                'objectives' => [
                    ['id' => 'obj_1', 'text' => 'Retrieve Phase Shard Alpha from the shattered spire', 'type' => 'collect', 'target' => 'phase_shard_alpha', 'required' => 1],
                    ['id' => 'obj_2', 'text' => 'Retrieve Phase Shard Beta amidst the gravity vortex', 'type' => 'collect', 'target' => 'phase_shard_beta', 'required' => 1],
                    ['id' => 'obj_3', 'text' => 'Retrieve Phase Shard Gamma past the patrol drones', 'type' => 'collect', 'target' => 'phase_shard_gamma', 'required' => 1]
                ],
                'prerequisites' => ['main_step' => 3],
                'story_flags' => ['completed_sm_shards_tomorrow'],
                'xp_reward' => 260,
                'rewards' => ['chrono_shards' => 3, 'lore_id' => 'lore_shards_of_tomorrow', 'title' => 'Phase Wanderer'],
                'is_replayable' => false,
                'sort_order' => 10
            ],
            [
                'id' => 'sm_w3_fallen_researcher',
                'world_id' => 'world_3',
                'title' => 'The Fallen Researcher',
                'description' => 'Discover the tragedy of Chief Engineer Alyssa Vance who attempted to overthrow The Chronarch from within the Timeline Engine.',
                'type' => 'lore',
                'npc_source' => 'vance_memorial_beacon',
                'objectives' => [
                    ['id' => 'obj_1', 'text' => 'Locate Engineer Vance damaged memory capsule', 'type' => 'reach', 'target' => 'vance_capsule', 'required' => 1],
                    ['id' => 'obj_2', 'text' => 'Decipher the 3 encrypted memory keys', 'type' => 'puzzle', 'target' => 'memory_key_decryptor', 'required' => 3],
                    ['id' => 'obj_3', 'text' => 'Synthesize Vance prototype disruption pulse', 'type' => 'interact', 'target' => 'prototype_fabricator', 'required' => 1]
                ],
                'prerequisites' => ['main_step' => 4],
                'story_flags' => ['completed_sm_fallen_researcher'],
                'xp_reward' => 290,
                'rewards' => ['chrono_shards' => 3, 'lore_id' => 'lore_alyssa_vance', 'title' => 'Rebel of Eternity'],
                'is_replayable' => false,
                'sort_order' => 11
            ],
            [
                'id' => 'sm_w3_storm_within',
                'world_id' => 'world_3',
                'title' => 'The Storm Within',
                'description' => 'Venture into the heart of the hyper-temporal lightning storm to silence a catastrophic feedback generator.',
                'type' => 'combat',
                'npc_source' => 'spire_emergency_klaxon',
                'objectives' => [
                    ['id' => 'obj_1', 'text' => 'Traverse the storm platforms while dodging lightning strikes', 'type' => 'reach', 'target' => 'storm_core_dais', 'required' => 1],
                    ['id' => 'obj_2', 'text' => 'Neutralize the 3 Storm Anomaly Guardians', 'type' => 'combat', 'target' => 'storm_anomaly_guardian', 'required' => 3],
                    ['id' => 'obj_3', 'text' => 'Overload and purge the feedback generator', 'type' => 'interact', 'target' => 'feedback_generator', 'required' => 1]
                ],
                'prerequisites' => ['main_step' => 5],
                'story_flags' => ['completed_sm_storm_within'],
                'xp_reward' => 320,
                'rewards' => ['chrono_shards' => 4, 'lore_id' => 'lore_storm_within', 'title' => 'Tempest Sovereign'],
                'is_replayable' => true,
                'sort_order' => 12
            ],

            // Final Chapter Optional Side Missions
            [
                'id' => 'sm_wf_echoes_convergence',
                'world_id' => 'world_final',
                'title' => 'Echoes of Convergence',
                'description' => 'Commune with the lingering conscious echoes of all three timelines before stepping to the Primordial Core.',
                'type' => 'time_echo',
                'npc_source' => 'chronologist_aethel',
                'objectives' => [
                    ['id' => 'obj_1', 'text' => 'Touch the memory of the Lost Kingdom', 'type' => 'interact', 'target' => 'echo_kingdom_crystal', 'required' => 1],
                    ['id' => 'obj_2', 'text' => 'Touch the memory of the Broken Present', 'type' => 'interact', 'target' => 'echo_city_terminal', 'required' => 1],
                    ['id' => 'obj_3', 'text' => 'Touch the memory of the Fractured Future', 'type' => 'interact', 'target' => 'echo_future_spire', 'required' => 1]
                ],
                'prerequisites' => ['main_step' => 1],
                'story_flags' => ['completed_sm_echoes_convergence'],
                'xp_reward' => 350,
                'rewards' => ['chrono_shards' => 5, 'lore_id' => 'lore_echoes_of_convergence', 'title' => 'Nexus Witness'],
                'is_replayable' => true,
                'sort_order' => 13
            ],
            [
                'id' => 'sm_wf_architect_cipher',
                'world_id' => 'world_final',
                'title' => "The Architect's Cipher",
                'description' => 'Solve the ancient mathematical riddle inscribed upon the foundation plinth of the Zero Horizon.',
                'type' => 'puzzle',
                'npc_source' => 'zero_horizon_plinth',
                'objectives' => [
                    ['id' => 'obj_1', 'text' => 'Decipher the 4 cosmic constants on the boundary pillars', 'type' => 'puzzle', 'target' => 'constant_pillar', 'required' => 4],
                    ['id' => 'obj_2', 'text' => 'Input the Prime Harmonic sequence into the altar', 'type' => 'interact', 'target' => 'prime_harmonic_altar', 'required' => 1]
                ],
                'prerequisites' => ['main_step' => 1],
                'story_flags' => ['completed_sm_architect_cipher'],
                'xp_reward' => 380,
                'rewards' => ['chrono_shards' => 5, 'lore_id' => 'lore_architects_cipher', 'title' => 'Master of the Cipher'],
                'is_replayable' => false,
                'sort_order' => 14
            ]
        ];

        foreach ($sideMissions as $m) {
            SideMission::updateOrCreate(['id' => $m['id']], $m);
        }

        // 2. COLLECTIBLES CATALOG
        $collectibles = [
            // World 1 Collectibles (Chrono Shards, Memory Fragments, Ancient Relics, Timeline Echoes)
            ['id' => 'col_w1_shard_01', 'world_id' => 'world_1', 'category' => 'chrono_shard', 'rarity' => 'common', 'name' => 'Chrono Shard: Courtyard Gate', 'description' => 'Gleaming crystal humming with gentle antiquity.', 'story_text' => 'The gate stood sentinel for five centuries before the first fracture.', 'location_hint' => 'Near the main courtyard gate entrance', 'coordinates' => [-6, 1.2, 8], 'xp_reward' => 25, 'journal_entry_id' => 'lore_gate_shard'],
            ['id' => 'col_w1_shard_02', 'world_id' => 'world_1', 'category' => 'chrono_shard', 'rarity' => 'common', 'name' => 'Chrono Shard: Sun Dial Arch', 'description' => 'A splinter of pure temporal energy embedded in ancient stonework.', 'story_text' => 'Solar alignments once guided the temporal rites of the High Monks.', 'location_hint' => 'Behind the crumbling solar arch', 'coordinates' => [8, 2.5, 4], 'xp_reward' => 25, 'journal_entry_id' => 'lore_sundial_shard'],
            ['id' => 'col_w1_shard_03', 'world_id' => 'world_1', 'category' => 'chrono_shard', 'rarity' => 'common', 'name' => 'Chrono Shard: Overlook Promontory', 'description' => 'A vibrant blue crystal radiating warmth.', 'story_text' => 'From this promontory, the entire valley was once visible in emerald bloom.', 'location_hint' => 'Clifftop overlook above the waterfall', 'coordinates' => [12, 4.0, -12], 'xp_reward' => 25, 'journal_entry_id' => 'lore_promontory_shard'],
            ['id' => 'col_w1_shard_04', 'world_id' => 'world_1', 'category' => 'chrono_shard', 'rarity' => 'common', 'name' => 'Chrono Shard: Waterfall Basin', 'description' => 'Cooled by millennia of rushing mountain water.', 'story_text' => 'The waters never froze, kept warm by subterranean leyline conduits.', 'location_hint' => 'Shallow pool beneath the waterfall', 'coordinates' => [-14, 0.5, -6], 'xp_reward' => 25, 'journal_entry_id' => 'lore_basin_shard'],
            ['id' => 'col_w1_mem_01', 'world_id' => 'world_1', 'category' => 'memory_fragment', 'rarity' => 'rare', 'name' => 'Memory Fragment: The Day Time Broke', 'description' => 'A crystalline recording containing a holographic memory echo.', 'story_text' => 'The skies burned indigo as the clock towers struck thirteen.', 'location_hint' => 'Inner sanctum vestibule', 'coordinates' => [2, 1.5, -18], 'xp_reward' => 45, 'journal_entry_id' => 'lore_day_time_broke'],
            ['id' => 'col_w1_mem_02', 'world_id' => 'world_1', 'category' => 'memory_fragment', 'rarity' => 'rare', 'name' => 'Memory Fragment: Archivist Vow', 'description' => 'A recorded pledge echoing through ancient parchment.', 'story_text' => 'I shall remember them, even when the stars forget their names.', 'location_hint' => 'Beside Eloria study alcove', 'coordinates' => [-4, 1.8, 14], 'xp_reward' => 45, 'journal_entry_id' => 'lore_archivist_vow'],
            ['id' => 'col_w1_relic_01', 'world_id' => 'world_1', 'category' => 'ancient_relic', 'rarity' => 'legendary', 'name' => 'The Sunfire Chalice', 'description' => 'An immaculate gold vessel crafted in the First Age.', 'story_text' => 'Filled only during the vernal equinox to bless the royal lineage.', 'location_hint' => 'Subterranean crypt altar', 'coordinates' => [0, -2.5, -22], 'xp_reward' => 75, 'journal_entry_id' => 'lore_sunfire_chalice'],
            ['id' => 'col_w1_echo_01', 'world_id' => 'world_1', 'category' => 'timeline_echo', 'rarity' => 'rare', 'name' => 'Timeline Echo: The Guardian Last Stand', 'description' => 'A translucent phantom repeating the final defense of the citadel.', 'story_text' => 'Hold the gate! The Traveler will come!', 'location_hint' => 'Watchtower rampart parapet', 'coordinates' => [15, 6.0, 10], 'xp_reward' => 50, 'journal_entry_id' => 'lore_guardian_stand'],

            // World 2 Collectibles
            ['id' => 'col_w2_shard_01', 'world_id' => 'world_2', 'category' => 'chrono_shard', 'rarity' => 'common', 'name' => 'Chrono Shard: Highway Overpass', 'description' => 'Fused into cracked industrial asphalt.', 'story_text' => 'Vehicles were abandoned mid-transit when the electromagnetic shock hit.', 'location_hint' => 'Crumbling highway ramp', 'coordinates' => [-8, 3.2, 15], 'xp_reward' => 25, 'journal_entry_id' => 'lore_overpass_shard'],
            ['id' => 'col_w2_shard_02', 'world_id' => 'world_2', 'category' => 'chrono_shard', 'rarity' => 'common', 'name' => 'Chrono Shard: Billboard Gantry', 'description' => 'Illuminated by flickering holographic neon.', 'story_text' => 'Advertisements for Chrono-Clean Energy still played on repeat for decades.', 'location_hint' => 'Metal scaffolding behind neon sign', 'coordinates' => [10, 5.0, 5], 'xp_reward' => 25, 'journal_entry_id' => 'lore_billboard_shard'],
            ['id' => 'col_w2_shard_03', 'world_id' => 'world_2', 'category' => 'chrono_shard', 'rarity' => 'common', 'name' => 'Chrono Shard: Subway Turnstile', 'description' => 'Found beneath a layer of crystalline dust.', 'story_text' => 'Thousands sought refuge underground before the air scrubbers failed.', 'location_hint' => 'Subway mezzanine stairs', 'coordinates' => [0, -1.5, 20], 'xp_reward' => 25, 'journal_entry_id' => 'lore_turnstile_shard'],
            ['id' => 'col_w2_mem_01', 'world_id' => 'world_2', 'category' => 'memory_fragment', 'rarity' => 'rare', 'name' => 'Memory Fragment: Emergency Protocol 9', 'description' => 'Audio data cube retrieved from city administration.', 'story_text' => 'All sectors are advised to initiate localized temporal quarantine.', 'location_hint' => 'City Council conference room ruins', 'coordinates' => [14, 4.2, -8], 'xp_reward' => 45, 'journal_entry_id' => 'lore_protocol_9'],
            ['id' => 'col_w2_relic_01', 'world_id' => 'world_2', 'category' => 'ancient_relic', 'rarity' => 'rare', 'name' => 'Prototype Quantum Battery', 'description' => 'Zero-point containment cell still holding 98% charge.', 'story_text' => 'Engineered by Hayes Dynamics in the twilight months before the fall.', 'location_hint' => 'Subterranean lab secure vault', 'coordinates' => [-12, -4.0, -15], 'xp_reward' => 60, 'journal_entry_id' => 'lore_quantum_battery'],
            ['id' => 'col_w2_echo_01', 'world_id' => 'world_2', 'category' => 'timeline_echo', 'rarity' => 'rare', 'name' => 'Timeline Echo: The Final Broadcast', 'description' => 'A spectral news anchor delivering the last live broadcast of 2026.', 'story_text' => 'We are losing contact with the western hemisphere. May heaven help us.', 'location_hint' => 'Broadcast antenna rooftop', 'coordinates' => [6, 8.5, -20], 'xp_reward' => 50, 'journal_entry_id' => 'lore_final_broadcast'],

            // World 3 Collectibles
            ['id' => 'col_w3_shard_01', 'world_id' => 'world_3', 'category' => 'chrono_shard', 'rarity' => 'common', 'name' => 'Chrono Shard: Sky Bridge Pier', 'description' => 'Suspended weightless in the quantum slipstream.', 'story_text' => 'Gravity became optional when the Chronarch decoupled planetary physics.', 'location_hint' => 'Underneath the first energy bridge', 'coordinates' => [0, 1.8, 18], 'xp_reward' => 30, 'journal_entry_id' => 'lore_sky_pier_shard'],
            ['id' => 'col_w3_shard_02', 'world_id' => 'world_3', 'category' => 'chrono_shard', 'rarity' => 'common', 'name' => 'Chrono Shard: Floating Monolith', 'description' => 'Ringing with high-frequency cosmic resonance.', 'story_text' => 'Fragments of the destroyed moon now orbit the central spire.', 'location_hint' => 'Floating asteroid cluster east of Spire', 'coordinates' => [18, 6.0, 0], 'xp_reward' => 30, 'journal_entry_id' => 'lore_monolith_shard'],
            ['id' => 'col_w3_shard_03', 'world_id' => 'world_3', 'category' => 'chrono_shard', 'rarity' => 'common', 'name' => 'Chrono Shard: Chronarch Threshold', 'description' => 'Pulsing with dark amethyst chronal energy.', 'story_text' => 'The threshold to the arena where all possibilities end.', 'location_hint' => 'Gate of the Timeline Arena', 'coordinates' => [0, 4.5, -30], 'xp_reward' => 30, 'journal_entry_id' => 'lore_threshold_shard'],
            ['id' => 'col_w3_mem_01', 'world_id' => 'world_3', 'category' => 'memory_fragment', 'rarity' => 'rare', 'name' => 'Memory Fragment: The Chronarch Genesis', 'description' => 'A direct recording of the man who chose to become the god of time.', 'story_text' => 'I watched my family wither across a thousand timelines. I will freeze this universe so none shall ever die again.', 'location_hint' => 'Research Spire apex sanctum', 'coordinates' => [0, 12.0, -10], 'xp_reward' => 60, 'journal_entry_id' => 'lore_chronarch_genesis'],
            ['id' => 'col_w3_rec_01', 'world_id' => 'world_3', 'category' => 'future_record', 'rarity' => 'legendary', 'name' => 'Future Record: Codex of the Final Epoch', 'description' => 'A diamond-etched ledger recording the death of all organic civilizations.', 'story_text' => 'Year 3140: Organic pulse ceases across all known star systems.', 'location_hint' => 'Observation station archive terminal', 'coordinates' => [-16, 7.5, 8], 'xp_reward' => 80, 'journal_entry_id' => 'lore_codex_final_epoch'],
            ['id' => 'col_w3_echo_01', 'world_id' => 'world_3', 'category' => 'timeline_echo', 'rarity' => 'rare', 'name' => 'Timeline Echo: Orion Reflection', 'description' => 'Orion staring out into the starless vacuum.', 'story_text' => 'We were so arrogant to think time was something we could tame.', 'location_hint' => 'Solitary cliff edge in the nebula', 'coordinates' => [-10, 3.5, 26], 'xp_reward' => 50, 'journal_entry_id' => 'lore_orion_reflection'],

            // Final Chapter Collectibles
            ['id' => 'col_wf_secret_01', 'world_id' => 'world_final', 'category' => 'secret_artifact', 'rarity' => 'legendary', 'name' => 'The Primordial Paradox Core', 'description' => 'An impossible artifact existing simultaneously in all states of matter.', 'story_text' => 'Neither created nor destroyed. The singular spark from which all timelines diverged.', 'location_hint' => 'Concealed plinth beneath the Zero Horizon', 'coordinates' => [0, -3.0, 0], 'xp_reward' => 100, 'journal_entry_id' => 'lore_primordial_core_secret'],
            ['id' => 'col_wf_echo_01', 'world_id' => 'world_final', 'category' => 'timeline_echo', 'rarity' => 'rare', 'name' => 'Timeline Echo: The Traveler Origin', 'description' => 'A vision of yourself waking up at the dawn of the continuum.', 'story_text' => 'You did not stumble into time. You were summoned by it.', 'location_hint' => 'Convergence dais ring edge', 'coordinates' => [8, 1.0, 8], 'xp_reward' => 60, 'journal_entry_id' => 'lore_traveler_origin']
        ];

        foreach ($collectibles as $c) {
            Collectible::updateOrCreate(['id' => $c['id']], $c);
        }

        // 3. SECRETS CATALOG
        $secrets = [
            // World 1 Secrets
            [
                'id' => 'sec_w1_hidden_alcove',
                'world_id' => 'world_1',
                'title' => 'The Hermit Alcove',
                'description' => 'A hidden room behind the ivy-covered castle rampart containing ancient journal fragments.',
                'discovery_type' => 'hidden_chamber',
                'hint' => 'Look for discolored stones behind the north waterfall curtain',
                'coordinates' => [-15, 2.0, -8],
                'xp_reward' => 60,
                'rewards' => ['chrono_shards' => 1, 'achievement' => 'secret_hermit_alcove']
            ],
            [
                'id' => 'sec_w1_cryptic_glyph',
                'world_id' => 'world_1',
                'title' => 'The First Glyph of Aervyn',
                'description' => 'An untouched runic inscription predating the citadel by three thousand years.',
                'discovery_type' => 'environmental_symbol',
                'hint' => 'Examine the underside of the central pedestal bridge',
                'coordinates' => [0, 0.2, 3],
                'xp_reward' => 50,
                'rewards' => ['chrono_shards' => 1, 'lore_id' => 'lore_first_glyph']
            ],
            [
                'id' => 'sec_w1_bell_tower_perch',
                'world_id' => 'world_1',
                'title' => 'The Silent Bell Perch',
                'description' => 'The highest reachable point in the Lost Kingdom courtyard.',
                'discovery_type' => 'alternate_path',
                'hint' => 'Climb the ruined battlements using double-jump and dash',
                'coordinates' => [12, 9.5, 6],
                'xp_reward' => 75,
                'rewards' => ['cosmetic_title' => 'Sky Ascendant']
            ],

            // World 2 Secrets
            [
                'id' => 'sec_w2_collapsed_bunker',
                'world_id' => 'world_2',
                'title' => 'Sub-Level 0 Shelter',
                'description' => 'A pre-fracture emergency survival vault containing preserved medical supplies and recordings.',
                'discovery_type' => 'hidden_chamber',
                'hint' => 'Interact with the cracked generator behind the rusted subway train',
                'coordinates' => [-6, -3.5, 12],
                'xp_reward' => 65,
                'rewards' => ['chrono_shards' => 1, 'lore_id' => 'lore_sublevel_0']
            ],
            [
                'id' => 'sec_w2_quantum_rift',
                'world_id' => 'world_2',
                'title' => 'The Micro-Rift of Hayes',
                'description' => 'A tiny, stable singularity hovering silently in an abandoned server closet.',
                'discovery_type' => 'temporal_echo',
                'hint' => 'Search the darkened office floor behind the security drone hangar',
                'coordinates' => [16, 2.8, -14],
                'xp_reward' => 70,
                'rewards' => ['chrono_shards' => 2, 'lore_id' => 'lore_micro_rift']
            ],

            // World 3 Secrets
            [
                'id' => 'sec_w3_floating_shrine',
                'world_id' => 'world_3',
                'title' => 'The Forgotten Chronarch Shrine',
                'description' => 'An isolated floating rock spire holding a private memorial erected by the young Chronarch.',
                'discovery_type' => 'hidden_chamber',
                'hint' => 'Jump across the falling phase debris at the western horizon',
                'coordinates' => [-22, 5.0, -12],
                'xp_reward' => 85,
                'rewards' => ['chrono_shards' => 2, 'lore_id' => 'lore_chronarch_shrine']
            ],
            [
                'id' => 'sec_w3_temporal_vortex',
                'world_id' => 'world_3',
                'title' => 'The Eye of the Void',
                'description' => 'A swirling gravity well that slows game time to 20% while standing within its aura.',
                'discovery_type' => 'secret_puzzle',
                'hint' => 'Align the three floating prism mirrors towards the nebular eye',
                'coordinates' => [15, 8.0, -18],
                'xp_reward' => 90,
                'rewards' => ['chrono_shards' => 2, 'cosmetic_title' => 'Voidwalker']
            ],

            // Final Chapter Secrets
            [
                'id' => 'sec_wf_chronarch_vault',
                'world_id' => 'world_final',
                'title' => 'The Zero Horizon Vault',
                'description' => 'A secret compartment built into the pedestal of the Primordial Core.',
                'discovery_type' => 'hidden_switch',
                'hint' => 'Walk counter-clockwise around the core dais without jumping',
                'coordinates' => [0, -1.0, -6],
                'xp_reward' => 100,
                'rewards' => ['chrono_shards' => 3, 'lore_id' => 'lore_vault_of_origins']
            ]
        ];

        foreach ($secrets as $s) {
            Secret::updateOrCreate(['id' => $s['id']], $s);
        }

        // 4. CHALLENGE DEFINITIONS
        $challenges = [
            [
                'id' => 'ch_w1_time_trial_courtyard',
                'world_id' => 'world_1',
                'challenge_type' => 'time_trial',
                'title' => 'Courtyard Speedrun',
                'description' => 'Collect 5 Keystone fragments and reach the portal dais in under 45 seconds.',
                'target_metric' => 45, // seconds
                'xp_reward' => 150,
                'rewards' => ['title' => 'Swift Sentinel', 'chrono_shards' => 2]
            ],
            [
                'id' => 'ch_w1_perfect_ruins',
                'world_id' => 'world_1',
                'challenge_type' => 'perfect_run',
                'title' => 'Untouchable Courtyard',
                'description' => 'Clear the ancient courtyard encounter without sustaining any damage.',
                'target_metric' => 0, // 0 hits
                'xp_reward' => 175,
                'rewards' => ['title' => 'Ghost of Antiquity', 'chrono_shards' => 2]
            ],
            [
                'id' => 'ch_w2_subway_speedrun',
                'world_id' => 'world_2',
                'challenge_type' => 'time_trial',
                'title' => 'Subway Sprint',
                'description' => 'Traverse the flooded subway tunnel from entrance to laboratory bulkhead in under 55 seconds.',
                'target_metric' => 55,
                'xp_reward' => 160,
                'rewards' => ['title' => 'Subway Phantom', 'chrono_shards' => 2]
            ],
            [
                'id' => 'ch_w2_anomaly_no_damage',
                'world_id' => 'world_2',
                'challenge_type' => 'perfect_run',
                'title' => 'Anomaly Reflex Master',
                'description' => 'Navigate through the Temporal Anomaly Zone without triggering any hazard shockwaves.',
                'target_metric' => 0,
                'xp_reward' => 180,
                'rewards' => ['title' => 'Temporal Acrobat', 'chrono_shards' => 3]
            ],
            [
                'id' => 'ch_w3_labyrinth_blitz',
                'world_id' => 'world_3',
                'challenge_type' => 'puzzle_challenge',
                'title' => 'Labyrinth Blitz',
                'description' => 'Solve the 3 temporal resonator switches in the Time Labyrinth in under 60 seconds.',
                'target_metric' => 60,
                'xp_reward' => 200,
                'rewards' => ['title' => 'Spire Decipherer', 'chrono_shards' => 3]
            ],
            [
                'id' => 'ch_w3_chronarch_hardcore',
                'world_id' => 'world_3',
                'challenge_type' => 'boss_challenge',
                'title' => 'Chronarch Titan Trial',
                'description' => 'Defeat The Chronarch in under 120 seconds with Time Freeze restricted.',
                'target_metric' => 120,
                'xp_reward' => 300,
                'rewards' => ['title' => 'Vanquisher of Time', 'chrono_shards' => 5]
            ]
        ];

        foreach ($challenges as $ch) {
            ChallengeDefinition::updateOrCreate(['id' => $ch['id']], $ch);
        }

        // 5. SIDE MISSIONS & EXPLORATION ACHIEVEMENTS
        $sideAchievements = [
            [
                'id' => 'complete_the_past',
                'title' => 'Complete the Past',
                'description' => 'Complete all side missions in the Lost Kingdom.',
                'category' => 'side_quest',
                'icon' => 'CheckCircle',
                'condition_type' => 'side_missions_world',
                'condition_target' => 'world_1',
                'xp_reward' => 250,
            ],
            [
                'id' => 'repair_the_present',
                'title' => 'Repair the Present',
                'description' => 'Complete all side missions in the Broken Present.',
                'category' => 'side_quest',
                'icon' => 'Wrench',
                'condition_type' => 'side_missions_world',
                'condition_target' => 'world_2',
                'xp_reward' => 275,
            ],
            [
                'id' => 'witness_the_future',
                'title' => 'Witness the Future',
                'description' => 'Complete all side missions in the Fractured Future.',
                'category' => 'side_quest',
                'icon' => 'Eye',
                'condition_type' => 'side_missions_world',
                'condition_target' => 'world_3',
                'xp_reward' => 300,
            ],
            [
                'id' => 'memory_keeper',
                'title' => 'Memory Keeper',
                'description' => 'Collect 3 or more Memory Fragments across the timelines.',
                'category' => 'collector',
                'icon' => 'BookOpen',
                'condition_type' => 'memories_collect',
                'condition_target' => '3',
                'xp_reward' => 200,
            ],
            [
                'id' => 'relic_hunter',
                'title' => 'Relic Hunter',
                'description' => 'Discover 2 or more legendary Ancient Relics or Future Records.',
                'category' => 'collector',
                'icon' => 'Sparkles',
                'condition_type' => 'relics_collect',
                'condition_target' => '2',
                'xp_reward' => 220,
            ],
            [
                'id' => 'secret_seeker',
                'title' => 'Secret Seeker',
                'description' => 'Discover 3 or more hidden environmental secrets.',
                'category' => 'explorer',
                'icon' => 'Key',
                'condition_type' => 'secrets_discover',
                'condition_target' => '3',
                'xp_reward' => 200,
            ],
            [
                'id' => 'ng_plus_awakened',
                'title' => 'New Game+ Awakened',
                'description' => 'Initiate your first New Game+ cycle to face enhanced temporal threats.',
                'category' => 'campaign',
                'icon' => 'RotateCcw',
                'condition_type' => 'ng_plus_start',
                'condition_target' => 'cycle_1',
                'xp_reward' => 350,
            ],
        ];

        foreach ($sideAchievements as $ach) {
            \App\Models\Achievement::updateOrCreate(['id' => $ach['id']], $ach);
        }
    }
}
