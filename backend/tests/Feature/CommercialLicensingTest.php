<?php

namespace Tests\Feature;

use App\Models\CommercialLicense;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Http\UploadedFile;
use Tests\TestCase;

class CommercialLicensingTest extends TestCase
{
    use DatabaseTransactions;

    private function createAdmin(): User
    {
        return User::factory()->create([
            'role' => 'admin',
            'is_active' => true,
        ]);
    }

    private function createPlayer(): User
    {
        return User::factory()->create([
            'role' => 'player',
            'is_active' => true,
        ]);
    }

    public function test_unauthenticated_and_non_admin_users_cannot_access_commercial_licenses(): void
    {
        $this->getJson('/api/admin/licenses')->assertStatus(401);
        $this->postJson('/api/admin/licenses', [])->assertStatus(401);
        $this->get('/api/admin/licenses/export')->assertStatus(401);

        $player = $this->createPlayer();
        $this->actingAs($player, 'sanctum')
            ->getJson('/api/admin/licenses')
            ->assertStatus(403);

        $this->actingAs($player, 'sanctum')
            ->postJson('/api/admin/licenses', ['buyer_company' => 'Intruder Corp'])
            ->assertStatus(403);
    }

    public function test_admin_can_manage_commercial_license_lifecycle_audit_history_and_safe_csv_export(): void
    {
        $admin = $this->createAdmin();

        $createRes = $this->actingAs($admin, 'sanctum')
            ->postJson('/api/admin/licenses', [
                'buyer_company' => '=HYPERLINK("http://evil.example","Studio Alpha")',
                'buyer_contact_name' => 'Alex Mercer',
                'buyer_email' => 'licensing@studioalpha.example',
                'license_type' => 'non_exclusive',
                'product_version' => '1.1.2',
                'purchase_reference' => 'PO-2026-0091',
                'issued_at' => '2026-12-01',
                'permitted_deployments' => 2,
                'white_label_permitted' => false,
                'source_code_included' => true,
                'redistribution_permitted' => false,
                'exclusivity_granted' => false,
                'status' => 'active',
                'handover_status' => 'package_delivered',
                'agreement_reference' => 'AGR-2026-01',
                'internal_notes' => 'CONFIDENTIAL_SELLER_MARGIN_NOTE_DO_NOT_EXPORT',
            ])
            ->assertStatus(201)
            ->assertJsonPath('success', true);

        $licenseId = $createRes->json('data.id');
        $this->assertStringStartsWith('AERVYN-NEX-', $createRes->json('data.license_code'));

        // Suspending without contractual reason fails validation
        $this->actingAs($admin, 'sanctum')
            ->postJson("/api/admin/licenses/{$licenseId}/status", [
                'status' => 'suspended',
            ])
            ->assertStatus(422);

        // Suspending with contractual reason succeeds & records audit history
        $this->actingAs($admin, 'sanctum')
            ->postJson("/api/admin/licenses/{$licenseId}/status", [
                'status' => 'suspended',
                'handover_status' => 'verified',
                'reason' => 'Pending milestone wire verification',
            ])
            ->assertStatus(200)
            ->assertJsonPath('data.status', 'suspended')
            ->assertJsonPath('data.handover_status', 'verified');

        $historyRes = $this->actingAs($admin, 'sanctum')
            ->getJson("/api/admin/licenses/{$licenseId}/history")
            ->assertStatus(200)
            ->assertJsonPath('success', true);

        $this->assertGreaterThanOrEqual(2, count($historyRes->json('history')));

        // CSV export neutralizes spreadsheet formula injection and omits internal_notes
        $exportRes = $this->actingAs($admin, 'sanctum')
            ->get('/api/admin/licenses/export')
            ->assertStatus(200);

        $csv = $exportRes->streamedContent();
        $this->assertStringContainsString("'=HYPERLINK", $csv);
        $this->assertStringNotContainsString('CONFIDENTIAL_SELLER_MARGIN_NOTE_DO_NOT_EXPORT', $csv);

        // Zero intrusive DRM: public branding & health never break when license ledger has suspended rows
        $this->getJson('/api/config/branding')->assertStatus(200)->assertJsonPath('success', true);
    }

    public function test_white_label_hardening_blocks_xss_invalid_uploads_and_setting_crossovers(): void
    {
        $admin = $this->createAdmin();

        // Block script/HTML injection in branding fields
        $this->actingAs($admin, 'sanctum')
            ->putJson('/api/admin/branding', [
                'white_label_enabled' => true,
                'product_name' => '<script>alert(1)</script>EVIL',
                'primary_color' => '#00D9FF',
            ])
            ->assertStatus(422);

        // Block disguised SVG upload pretending to be favicon PNG
        $fakeFavicon = UploadedFile::fake()->createWithContent(
            'evil.png',
            '<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"></svg>'
        );
        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/admin/branding/favicon', ['favicon' => $fakeFavicon])
            ->assertStatus(422);

        // Block tiny/invalid logo dimension upload (10x10 < 32x32 minimum)
        $tinyLogo = UploadedFile::fake()->createWithContent('tiny.png', $this->makePngBytes(10, 10));
        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/admin/branding/logo', ['logo' => $tinyLogo])
            ->assertStatus(422);

        // Accept valid 128x128 PNG logo
        $validLogo = UploadedFile::fake()->createWithContent('brand.png', $this->makePngBytes(128, 128));
        $uploadRes = $this->actingAs($admin, 'sanctum')
            ->postJson('/api/admin/branding/logo', ['logo' => $validLogo])
            ->assertStatus(200)
            ->assertJsonPath('success', true);

        $uploadedUrl = $uploadRes->json('logo_url');
        if ($uploadedUrl && str_starts_with($uploadedUrl, '/uploads/branding/')) {
            @unlink(public_path(ltrim($uploadedUrl, '/')));
        }

        // Prevent generic admin settings endpoint from mutating white_label_* or maintenance_* keys
        $this->actingAs($admin, 'sanctum')
            ->putJson('/api/admin/settings', [
                'settings' => [
                    ['key' => 'white_label_enabled', 'value' => 'true'],
                ],
            ])
            ->assertStatus(422);

        // Reset restores official AERVYN defaults cleanly
        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/admin/branding/reset')
            ->assertStatus(200)
            ->assertJsonPath('defaults.logo_url', '/assets/aervyn-logo.png')
            ->assertJsonPath('defaults.product_name', 'AERVYN: ECHOES OF TIME');
    }

    private function makePngBytes(int $width, int $height): string
    {
        $chunk = static function (string $type, string $data): string {
            return pack('N', strlen($data)) . $type . $data . pack('N', crc32($type . $data));
        };
        $ihdr = pack('NNCCCCC', $width, $height, 8, 2, 0, 0, 0);
        $rawScanline = "\x00" . str_repeat("\x00\xd9\xff", $width);
        $idat = gzcompress(str_repeat($rawScanline, $height));

        return "\x89PNG\r\n\x1a\n"
            . $chunk('IHDR', $ihdr)
            . $chunk('IDAT', $idat)
            . $chunk('IEND', '');
    }
}
