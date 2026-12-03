<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class BuyerInquiry extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
        'email',
        'phone',
        'company',
        'buyer_type',
        'country',
        'inquiry_type',
        'interested_package',
        'project_requirements',
        'customization_scope',
        'budget_range',
        'expected_timeline',
        'decision_maker_status',
        'hosting_preference',
        'preferred_contact',
        'message',
        'status',
        'priority',
        'qualification_score',
        'qualification_breakdown',
        'assigned_admin_id',
        'admin_notes',
        'follow_up_date',
        'demo_scheduled_at',
        'proposal_sent_at',
        'decision_date',
        'follow_up_notes',
        'last_contacted_at',
        'status_history',
        'ip_address',
    ];

    protected function casts(): array
    {
        return [
            'customization_scope' => 'array',
            'qualification_breakdown' => 'array',
            'follow_up_date' => 'date',
            'demo_scheduled_at' => 'date',
            'proposal_sent_at' => 'date',
            'decision_date' => 'date',
            'last_contacted_at' => 'datetime',
            'status_history' => 'array',
            'created_at' => 'datetime',
            'updated_at' => 'datetime',
        ];
    }

    /**
     * Explainable Sales Qualification Score (0-100).
     * Evaluates stated B2B commercial criteria only; does not predict revenue or use personal traits.
     */
    public static function computeQualificationScore(array $data, bool $hasDemoEngagement = false): array
    {
        $companyPts = !empty(trim((string) ($data['company'] ?? ''))) ? 12 : 0;
        $buyerTypePts = !empty($data['buyer_type']) ? 8 : 0;
        $businessRelevance = $companyPts + $buyerTypePts; // max 20

        $budget = strtolower(trim((string) ($data['budget_range'] ?? '')));
        $budgetPts = 0;
        if (str_contains($budget, '50k') || str_contains($budget, '25k')) {
            $budgetPts = 15;
        } elseif (str_contains($budget, '10k') || $budget !== '') {
            $budgetPts = 10;
        }

        $timeline = strtolower(trim((string) ($data['expected_timeline'] ?? '')));
        $timelinePts = 0;
        if (str_contains($timeline, 'immediate') || str_contains($timeline, '1_month') || str_contains($timeline, '1-3')) {
            $timelinePts = 15;
        } elseif ($timeline !== '' && !str_contains($timeline, 'exploratory')) {
            $timelinePts = 10;
        } elseif ($timeline !== '') {
            $timelinePts = 5;
        }

        $type = $data['inquiry_type'] ?? '';
        $pkgPts = in_array($type, ['game_purchase', 'white_label', 'b2b_licensing', 'partnership'], true) ? 15
            : (in_array($type, ['customization', 'reskin', 'technical_inquiry'], true) ? 10 : 5);

        $scope = $data['customization_scope'] ?? null;
        $hasScopeItems = is_array($scope) && count(array_filter($scope, fn ($v) => !empty($v))) > 0;
        $reqLen = strlen(trim((string) ($data['project_requirements'] ?? '') . ' ' . ($data['message'] ?? '')));
        $customPts = $hasScopeItems ? 15 : ($reqLen >= 80 ? 9 : 4);

        $dm = strtolower(trim((string) ($data['decision_maker_status'] ?? '')));
        $dmPts = $dm === 'decision_maker' ? 10 : (in_array($dm, ['evaluator', 'influencer'], true) ? 6 : 0);

        $status = $data['status'] ?? 'new';
        $demoPts = ($hasDemoEngagement || in_array($status, ['demo_completed', 'proposal_sent', 'negotiation', 'won'], true))
            ? 10
            : (in_array($status, ['demo_scheduled', 'demo_sent', 'qualified'], true) ? 5 : 0);

        $total = min(100, $businessRelevance + $budgetPts + $timelinePts + $pkgPts + $customPts + $dmPts + $demoPts);

        return [
            'score' => $total,
            'label' => 'Sales Qualification Score',
            'factors' => [
                'business_relevance' => ['points' => $businessRelevance, 'max' => 20],
                'budget_indication' => ['points' => $budgetPts, 'max' => 15],
                'timeline' => ['points' => $timelinePts, 'max' => 15],
                'package_interest' => ['points' => $pkgPts, 'max' => 15],
                'customization_requirement' => ['points' => $customPts, 'max' => 15],
                'decision_maker_status' => ['points' => $dmPts, 'max' => 10],
                'demo_engagement' => ['points' => $demoPts, 'max' => 10],
            ],
        ];
    }
}
