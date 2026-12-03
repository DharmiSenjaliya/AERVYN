<?php

namespace Tests\Feature;

use App\Models\AdminActivityLog;
use App\Models\BuyerInquiry;
use App\Models\BuyerProposal;
use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class B2BSalesConversionTest extends TestCase
{
    public function test_public_inquiry_captures_b2b_qualification_and_computes_explainable_score(): void
    {
        $res = $this->withServerVariables(['REMOTE_ADDR' => '198.51.100.11'])->postJson('/api/inquiries', [
            'name' => 'Marcus Vance',
            'email' => 'mvance@nexusinteractive.example',
            'company' => 'Nexus Interactive Publishing',
            'buyer_type' => 'publisher',
            'country' => 'United Kingdom',
            'inquiry_type' => 'b2b_licensing',
            'interested_package' => 'Package B — Commercial License',
            'budget_range' => '$25k-$50k',
            'expected_timeline' => '1-3 months',
            'decision_maker_status' => 'decision_maker',
            'hosting_preference' => 'vps',
            'customization_scope' => [
                'branding' => ['title', 'logo'],
                'localization' => ['subtitles'],
            ],
            'message' => 'Evaluating AERVYN for commercial web portal distribution across our European publishing network.',
        ]);

        $res->assertStatus(201);
        $inquiry = BuyerInquiry::findOrFail($res->json('inquiry_id'));
        $this->assertSame('publisher', $inquiry->buyer_type);
        $this->assertSame('decision_maker', $inquiry->decision_maker_status);
        $this->assertSame('vps', $inquiry->hosting_preference);
        $this->assertGreaterThanOrEqual(70, (int) $inquiry->qualification_score);
        $this->assertSame('Sales Qualification Score', $inquiry->qualification_breakdown['label'] ?? null);
        $this->assertSame('new', $inquiry->status); // Never auto-marked WON
    }

    public function test_allowlisted_buyer_documents_serve_only_safe_docs(): void
    {
        $listRes = $this->getJson('/api/buyer-demo/documents');
        $listRes->assertStatus(200)
            ->assertJsonPath('status', 'success');

        $this->get('/api/buyer-demo/documents/product-overview')->assertStatus(200);
        $this->get('/api/buyer-demo/documents/licensing-guide')->assertStatus(200);

        // Internal security docs & traversal paths blocked
        $this->get('/api/buyer-demo/documents/SECURITY_GUIDE')->assertStatus(404);
        $this->get('/api/buyer-demo/documents/security-guide')->assertStatus(404);
        $this->get('/api/buyer-demo/documents/..%2F..%2F.env')->assertStatus(404);
    }

    public function test_admin_pipeline_statuses_analytics_proposals_and_audit_logs(): void
    {
        $admin = User::where('role', 'admin')->first();
        $player = User::firstOrCreate(
            ['email' => 'b2b_nonadmin@aervyn.local'],
            [
                'name' => 'NonAdmin',
                'password' => Hash::make('Password123!'),
                'role' => 'player',
                'is_active' => true,
            ]
        );

        // Security boundaries: guest 401, ordinary player 403
        $this->getJson('/api/admin/proposals')->assertStatus(401);
        $this->actingAs($player, 'sanctum')->getJson('/api/admin/proposals')->assertStatus(403);
        $this->actingAs($player, 'sanctum')->postJson('/api/admin/proposals', [])->assertStatus(403);

        $inquiry = BuyerInquiry::create([
            'name' => 'Sora Takahashi',
            'email' => 'sora@studio-alpha.example',
            'company' => 'Studio Alpha',
            'buyer_type' => 'game_studio',
            'inquiry_type' => 'game_purchase',
            'interested_package' => 'Package A — Game Source',
            'message' => 'Full source evaluation request for Studio Alpha platform team.',
            'status' => 'new',
            'priority' => 'high',
        ]);

        // Test Section 11 pipeline transitions
        foreach (['qualified', 'demo_scheduled', 'demo_completed', 'on_hold'] as $status) {
            $this->actingAs($admin, 'sanctum')
                ->putJson("/api/admin/inquiries/{$inquiry->id}", [
                    'status' => $status,
                    'priority' => 'high',
                    'demo_scheduled_at' => date('Y-m-d', strtotime('+2 days')),
                ])
                ->assertStatus(200)
                ->assertJsonPath('data.status', $status);
        }

        // Test Proposal creation & configurable estimate calculation
        $propRes = $this->actingAs($admin, 'sanctum')->postJson('/api/admin/proposals', [
            'inquiry_id' => $inquiry->id,
            'buyer_company' => 'Studio Alpha',
            'buyer_contact_name' => 'Sora Takahashi',
            'buyer_email' => 'sora@studio-alpha.example',
            'buyer_type' => 'game_studio',
            'package_tier' => 'core_source',
            'license_model' => 'source_transfer',
            'currency' => 'USD',
            'deployment_target' => 'Private Linux VPS',
            'support_plan' => 'Onboarding walkthrough',
            'estimated_timeline' => '4 weeks',
            'scope_breakdown' => [
                'included' => 'Existing 4-world campaign and admin portal',
                'configuration' => 'White-label CSS & CMS branding',
                'customization' => 'Optional Chapter 5 expansion scoping',
                'third_party_integration' => 'None included by default',
                'new_content' => 'Separately scoped',
                'post_delivery_support' => '30-day deployment assistance',
            ],
            'estimate_items' => [
                ['component' => 'base_package', 'amount' => 12000, 'notes' => 'Core source package'],
                ['component' => 'deployment', 'amount' => 1500, 'notes' => 'Staging verification'],
            ],
            'commercial_notes' => 'Draft commercial estimate subject to contract review.',
        ]);

        $propRes->assertStatus(201)
            ->assertJsonPath('disclaimer', BuyerProposal::LEGAL_DISCLAIMER)
            ->assertJsonPath('data.total_amount', '13500.00')
            ->assertJsonPath('data.status', 'draft');

        $propId = $propRes->json('data.id');

        // Mark sent -> transitions linked inquiry to proposal_sent and sets sent_at
        $sendRes = $this->actingAs($admin, 'sanctum')->postJson("/api/admin/proposals/{$propId}/status", [
            'status' => 'sent',
        ]);
        $sendRes->assertStatus(200)->assertJsonPath('data.status', 'sent');
        $this->assertNotNull($sendRes->json('data.sent_at'));

        // Analytics endpoints reflect real counts
        $this->actingAs($admin, 'sanctum')->getJson('/api/admin/inquiries/analytics')
            ->assertStatus(200)
            ->assertJsonStructure(['demo_funnel', 'presentation_analytics', 'leads_over_time', 'leads_by_buyer_type', 'leads_by_package', 'leads_by_status']);

        // Buyer demo link audit log leaves no plaintext tokens in logs
        $demoCreate = $this->actingAs($admin, 'sanctum')->postJson('/api/admin/buyer-demo/links', [
            'buyer_name' => 'Audit Check Buyer',
            'company' => 'Audit Corp',
            'access_tier' => 'evaluator',
        ])->assertStatus(201);

        $plainToken = $demoCreate->json('data.plain_token');
        $audit = AdminActivityLog::where('action', 'BUYER_DEMO_CREATED')->latest('id')->first();
        $this->assertNotNull($audit);
        $this->assertStringNotContainsString($plainToken, json_encode($audit->details));
    }
}
