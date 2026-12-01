<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\GameSetting;
use App\Models\AdminActivityLog;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Cache;

class AdminProductContentController extends Controller
{
    /**
     * Default Commercial Product & Showcase CMS Content
     */
    public const DEFAULT_CONTENT = [
        'hero_title' => 'AERVYN: ECHOES OF TIME',
        'hero_tagline' => 'CHANGE THE PAST. SURVIVE THE PRESENT. DISCOVER THE FUTURE.',
        'hero_intro' => 'An original, story-driven 3D adventure through fractured timelines. Uncover the mystery of the ancient Chrono Keystone, traverse corrupted eras, solve environmental puzzles, and restore the continuum.',
        'overview_heading' => 'A High-Performance Web-First 3D Gaming Product',
        'overview_text' => 'AERVYN: ECHOES OF TIME is a standalone, browser-executable 3D action-adventure title built with React, Three.js, and Laravel 12. Engineered with procedural 3D environments and browser-native Web Audio for seamless cross-platform evaluation.',
        'cta_demo_label' => 'PLAY DEMO',
        'cta_explore_label' => 'EXPLORE PRODUCT',
        'cta_quote_label' => 'REQUEST A QUOTE',
        'contact_email' => 'licensing@aervyn.game',
        'contact_phone' => '+1 (555) 019-2834',

        // Buyer Packages (Configurable Pricing)
        'package_a_name' => 'Complete Game Source Code',
        'package_a_price' => 'CONTACT FOR PRICING',
        'package_a_desc' => 'Full AERVYN frontend (React + Three.js), Laravel 12 backend API, MySQL database schema, 4 story worlds, 23-module admin panel, and technical handover documentation.',
        'package_b_name' => 'Game + Customization',
        'package_b_price' => 'CONTACT FOR PRICING',
        'package_b_desc' => 'Everything in Complete Game Source Code PLUS bespoke branding, logo integration, theme color tuning, and custom scenario adjustments.',
        'package_c_name' => 'White-Label Edition',
        'package_c_price' => 'CONTACT FOR PRICING',
        'package_c_desc' => 'Turnkey white-label branding configuration, publisher identity isolation, deployment support, and priority technical setup assistance.',

        // Showcase, Trailer & Gallery CMS Configuration
        'trailer_title' => 'Cinematic In-Engine 3D Trailer',
        'trailer_subtitle' => 'Real-time WebGL flythrough across all four AERVYN worlds paired with procedural Web Audio synthesis.',
        'trailer_default_cut' => 'main',
        'gallery_title' => 'Real In-Engine Screenshot Gallery',
        'gallery_subtitle' => 'Direct WebGL captures from the live 3D environments, HUD gameplay, game launcher, and commercial buyer showcase.',
        'world_1_desc' => 'Ancient stone fortresses, overgrown mystic sanctums, and forgotten catacombs where the first Chrono Keystone was forged.',
        'world_2_desc' => 'A decaying urban metropolis caught in temporal tremors. Navigate shattered overpasses, electrical hazards, and underground labs.',
        'world_3_desc' => 'Floating celestial spires above a cosmic void. Outmaneuver the shifting Time Labyrinth and confront The Chronarch.',
        'world_4_desc' => 'Celestial sanctuary adrift at the convergence of all timelines where two branching campaign endings await.',
        'presentation_enabled' => 'true',
    ];

    /**
     * Get product content & showcase CMS data
     */
    public function index(): JsonResponse
    {
        $content = Cache::remember('aervyn_public_product_content', 300, function () {
            $settings = GameSetting::where('category', 'product_content')->pluck('value', 'key')->toArray();

            $content = [];
            foreach (self::DEFAULT_CONTENT as $key => $defaultVal) {
                $content[$key] = $settings[$key] ?? $defaultVal;
            }

            // Alias fields for seamless compatibility with both legacy & updated frontend keys
            $content['tagline'] = $content['hero_tagline'];
            $content['intro_text'] = $content['hero_intro'];

            return $content;
        });

        return response()->json([
            'success' => true,
            'content' => $content,
            'data' => $content,
            'defaults' => self::DEFAULT_CONTENT,
        ]);
    }

    /**
     * Update product content & showcase CMS data with strict admin validation
     */
    public function update(Request $request): JsonResponse
    {
        $payload = $request->all();
        // Support alias keys from frontend forms
        if (!isset($payload['hero_tagline']) && isset($payload['tagline'])) {
            $payload['hero_tagline'] = $payload['tagline'];
        }
        if (!isset($payload['hero_intro']) && isset($payload['intro_text'])) {
            $payload['hero_intro'] = $payload['intro_text'];
        }
        $request->merge($payload);

        $validated = $request->validate([
            'hero_title' => 'nullable|string|max:150',
            'hero_tagline' => 'nullable|string|max:250',
            'hero_intro' => 'nullable|string|max:1000',
            'overview_heading' => 'nullable|string|max:200',
            'overview_text' => 'nullable|string|max:2000',
            'cta_demo_label' => 'nullable|string|max:50',
            'cta_explore_label' => 'nullable|string|max:50',
            'cta_quote_label' => 'nullable|string|max:50',
            'contact_email' => 'nullable|email|max:100',
            'contact_phone' => 'nullable|string|max:50',
            'package_a_name' => 'nullable|string|max:120',
            'package_a_price' => 'nullable|string|max:80',
            'package_a_desc' => 'nullable|string|max:600',
            'package_b_name' => 'nullable|string|max:120',
            'package_b_price' => 'nullable|string|max:80',
            'package_b_desc' => 'nullable|string|max:600',
            'package_c_name' => 'nullable|string|max:120',
            'package_c_price' => 'nullable|string|max:80',
            'package_c_desc' => 'nullable|string|max:600',
            'trailer_title' => 'nullable|string|max:150',
            'trailer_subtitle' => 'nullable|string|max:500',
            'trailer_default_cut' => 'nullable|string|in:main,teaser,buyer',
            'gallery_title' => 'nullable|string|max:150',
            'gallery_subtitle' => 'nullable|string|max:500',
            'world_1_desc' => 'nullable|string|max:600',
            'world_2_desc' => 'nullable|string|max:600',
            'world_3_desc' => 'nullable|string|max:600',
            'world_4_desc' => 'nullable|string|max:600',
            'presentation_enabled' => 'nullable|string|in:true,false',
        ]);

        foreach ($validated as $key => $val) {
            if ($val !== null) {
                GameSetting::set($key, strip_tags($val), 'Product content CMS: ' . $key, 'product_content');
            }
        }

        AdminActivityLog::log('UPDATE_PRODUCT_CONTENT', 'game_settings', 'product_content');
        Cache::forget('aervyn_public_product_content');

        $settings = GameSetting::where('category', 'product_content')->pluck('value', 'key')->toArray();
        $content = [];
        foreach (self::DEFAULT_CONTENT as $key => $defaultVal) {
            $content[$key] = $settings[$key] ?? $defaultVal;
        }
        $content['tagline'] = $content['hero_tagline'];
        $content['intro_text'] = $content['hero_intro'];

        return response()->json([
            'success' => true,
            'message' => 'Product & showcase content CMS updated successfully.',
            'content' => $content,
            'data' => $content,
        ]);
    }

    /**
     * Reset product content CMS to defaults
     */
    public function reset(): JsonResponse
    {
        GameSetting::where('category', 'product_content')->delete();

        AdminActivityLog::log('RESET_PRODUCT_CONTENT', 'game_settings', 'product_content');
        Cache::forget('aervyn_public_product_content');

        $content = self::DEFAULT_CONTENT;
        $content['tagline'] = $content['hero_tagline'];
        $content['intro_text'] = $content['hero_intro'];

        return response()->json([
            'success' => true,
            'message' => 'Product content reset to defaults.',
            'content' => $content,
            'data' => $content,
            'defaults' => self::DEFAULT_CONTENT,
        ]);
    }
}
