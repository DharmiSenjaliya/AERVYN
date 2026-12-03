<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdminActivityLog;
use App\Models\BuyerInquiry;
use App\Models\BuyerProposal;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminProposalController extends Controller
{
    private const STATUSES = ['draft', 'sent', 'viewed', 'negotiation', 'accepted', 'rejected', 'expired'];
    private const PACKAGE_TIERS = ['core_source', 'commercial_license', 'white_label', 'custom_development'];
    private const LICENSE_MODELS = ['non_exclusive', 'exclusive', 'source_transfer', 'white_label', 'custom'];

    /**
     * List B2B commercial proposals with real status summary counts.
     */
    public function index(Request $request): JsonResponse
    {
        $query = BuyerProposal::with('inquiry:id,name,company,status')->latest();

        if ($request->filled('status') && $request->query('status') !== 'all') {
            $query->where('status', $request->query('status'));
        }

        if ($request->filled('q')) {
            $q = trim((string) $request->query('q'));
            $query->where(function ($sub) use ($q) {
                $sub->where('proposal_code', 'LIKE', "%{$q}%")
                    ->orWhere('buyer_company', 'LIKE', "%{$q}%")
                    ->orWhere('buyer_contact_name', 'LIKE', "%{$q}%");
            });
        }

        $proposals = $query->paginate(25);

        $counts = [
            'total' => BuyerProposal::count(),
        ];
        foreach (self::STATUSES as $st) {
            $counts[$st] = BuyerProposal::where('status', $st)->count();
        }

        return response()->json([
            'success' => true,
            'disclaimer' => BuyerProposal::LEGAL_DISCLAIMER,
            'data' => $proposals->items(),
            'kpis' => $counts,
            'pagination' => [
                'current_page' => $proposals->currentPage(),
                'last_page' => $proposals->lastPage(),
                'total' => $proposals->total(),
            ],
        ]);
    }

    /**
     * Prepare a structured B2B commercial proposal draft and configurable estimate.
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'inquiry_id' => 'nullable|integer|exists:buyer_inquiries,id',
            'buyer_company' => 'required|string|max:160',
            'buyer_contact_name' => 'required|string|max:120',
            'buyer_email' => 'required|email|max:160',
            'buyer_type' => 'nullable|string|max:48',
            'package_tier' => 'required|in:' . implode(',', self::PACKAGE_TIERS),
            'license_model' => 'required|in:' . implode(',', self::LICENSE_MODELS),
            'scope_breakdown' => 'nullable|array',
            'estimate_items' => 'nullable|array',
            'currency' => 'nullable|string|in:USD,EUR,GBP',
            'deployment_target' => 'nullable|string|max:120',
            'support_plan' => 'nullable|string|max:120',
            'estimated_timeline' => 'nullable|string|max:80',
            'valid_until' => 'nullable|date',
            'commercial_notes' => 'nullable|string|max:4000',
        ]);

        [$cleanItems, $total] = $this->sanitizeEstimateItems($validated['estimate_items'] ?? []);

        $proposal = BuyerProposal::create([
            'proposal_code' => BuyerProposal::nextProposalCode(),
            'inquiry_id' => $validated['inquiry_id'] ?? null,
            'created_by' => $request->user()?->id,
            'buyer_company' => strip_tags($validated['buyer_company']),
            'buyer_contact_name' => strip_tags($validated['buyer_contact_name']),
            'buyer_email' => strtolower(trim($validated['buyer_email'])),
            'buyer_type' => $validated['buyer_type'] ?? null,
            'package_tier' => $validated['package_tier'],
            'license_model' => $validated['license_model'],
            'status' => 'draft',
            'scope_breakdown' => $this->sanitizeScope($validated['scope_breakdown'] ?? []),
            'estimate_items' => $cleanItems,
            'currency' => $validated['currency'] ?? 'USD',
            'total_amount' => $total,
            'deployment_target' => isset($validated['deployment_target']) ? strip_tags($validated['deployment_target']) : null,
            'support_plan' => isset($validated['support_plan']) ? strip_tags($validated['support_plan']) : null,
            'estimated_timeline' => isset($validated['estimated_timeline']) ? strip_tags($validated['estimated_timeline']) : null,
            'valid_until' => $validated['valid_until'] ?? null,
            'commercial_notes' => isset($validated['commercial_notes']) ? strip_tags($validated['commercial_notes']) : null,
        ]);

        AdminActivityLog::log('PROPOSAL_CREATED', 'buyer_proposal', (string) $proposal->id, [
            'proposal_code' => $proposal->proposal_code,
            'buyer_company' => $proposal->buyer_company,
            'package_tier' => $proposal->package_tier,
            'currency' => $proposal->currency,
            'total_amount' => (string) $proposal->total_amount,
        ]);

        return response()->json([
            'success' => true,
            'disclaimer' => BuyerProposal::LEGAL_DISCLAIMER,
            'message' => 'Commercial proposal draft prepared.',
            'data' => $proposal,
        ], 201);
    }

    /**
     * Update proposal configuration, scope separation, and estimate components.
     */
    public function update(Request $request, int $id): JsonResponse
    {
        $proposal = BuyerProposal::findOrFail($id);

        $validated = $request->validate([
            'buyer_company' => 'required|string|max:160',
            'buyer_contact_name' => 'required|string|max:120',
            'buyer_email' => 'required|email|max:160',
            'buyer_type' => 'nullable|string|max:48',
            'package_tier' => 'required|in:' . implode(',', self::PACKAGE_TIERS),
            'license_model' => 'required|in:' . implode(',', self::LICENSE_MODELS),
            'scope_breakdown' => 'nullable|array',
            'estimate_items' => 'nullable|array',
            'currency' => 'nullable|string|in:USD,EUR,GBP',
            'deployment_target' => 'nullable|string|max:120',
            'support_plan' => 'nullable|string|max:120',
            'estimated_timeline' => 'nullable|string|max:80',
            'valid_until' => 'nullable|date',
            'commercial_notes' => 'nullable|string|max:4000',
        ]);

        [$cleanItems, $total] = $this->sanitizeEstimateItems($validated['estimate_items'] ?? []);

        $proposal->update([
            'buyer_company' => strip_tags($validated['buyer_company']),
            'buyer_contact_name' => strip_tags($validated['buyer_contact_name']),
            'buyer_email' => strtolower(trim($validated['buyer_email'])),
            'buyer_type' => $validated['buyer_type'] ?? null,
            'package_tier' => $validated['package_tier'],
            'license_model' => $validated['license_model'],
            'scope_breakdown' => $this->sanitizeScope($validated['scope_breakdown'] ?? []),
            'estimate_items' => $cleanItems,
            'currency' => $validated['currency'] ?? $proposal->currency,
            'total_amount' => $total,
            'deployment_target' => isset($validated['deployment_target']) ? strip_tags($validated['deployment_target']) : null,
            'support_plan' => isset($validated['support_plan']) ? strip_tags($validated['support_plan']) : null,
            'estimated_timeline' => isset($validated['estimated_timeline']) ? strip_tags($validated['estimated_timeline']) : null,
            'valid_until' => $validated['valid_until'] ?? null,
            'commercial_notes' => isset($validated['commercial_notes']) ? strip_tags($validated['commercial_notes']) : null,
        ]);

        AdminActivityLog::log('PROPOSAL_UPDATED', 'buyer_proposal', (string) $proposal->id, [
            'proposal_code' => $proposal->proposal_code,
            'total_amount' => (string) $proposal->total_amount,
        ]);

        return response()->json([
            'success' => true,
            'disclaimer' => BuyerProposal::LEGAL_DISCLAIMER,
            'message' => 'Proposal updated successfully.',
            'data' => $proposal->fresh(),
        ]);
    }

    /**
     * Explicit admin-triggered proposal status transition.
     * Note: Never marks 'viewed' automatically without explicit verification.
     */
    public function updateStatus(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'status' => 'required|in:' . implode(',', self::STATUSES),
        ]);

        $proposal = BuyerProposal::findOrFail($id);
        $oldStatus = $proposal->status;
        $proposal->status = $validated['status'];

        if ($validated['status'] === 'sent' && $proposal->sent_at === null) {
            $proposal->sent_at = now();
        }
        $proposal->save();

        if ($proposal->inquiry_id && $validated['status'] === 'sent') {
            $inq = BuyerInquiry::find($proposal->inquiry_id);
            if ($inq && in_array($inq->status, ['new', 'contacted', 'qualified', 'demo_scheduled', 'demo_completed'], true)) {
                $inq->status = 'proposal_sent';
                $inq->proposal_sent_at = now()->toDateString();
                $inq->save();
            }
        }

        $action = $validated['status'] === 'sent' ? 'PROPOSAL_SENT' : 'PROPOSAL_STATUS_CHANGED';
        AdminActivityLog::log($action, 'buyer_proposal', (string) $proposal->id, [
            'proposal_code' => $proposal->proposal_code,
            'from_status' => $oldStatus,
            'to_status' => $proposal->status,
        ]);

        return response()->json([
            'success' => true,
            'disclaimer' => BuyerProposal::LEGAL_DISCLAIMER,
            'message' => 'Proposal status updated.',
            'data' => $proposal,
        ]);
    }

    private function sanitizeEstimateItems(array $raw): array
    {
        $clean = [];
        $total = 0.0;
        $allowedKeys = ['base_package', 'white_label', 'customization', 'deployment', 'support', 'maintenance'];

        foreach ($raw as $key => $val) {
            if (is_array($val)) {
                $k = strip_tags((string) ($val['component'] ?? $key));
                $amount = max(0, round((float) ($val['amount'] ?? 0), 2));
                $notes = strip_tags((string) ($val['notes'] ?? ''));
            } else {
                $k = strip_tags((string) $key);
                $amount = max(0, round((float) $val, 2));
                $notes = '';
            }
            if (!in_array($k, $allowedKeys, true) && $k === '') {
                continue;
            }
            $clean[] = ['component' => $k, 'amount' => $amount, 'notes' => $notes];
            $total += $amount;
        }

        return [$clean, round($total, 2)];
    }

    private function sanitizeScope(array $raw): array
    {
        $keys = ['included', 'configuration', 'customization', 'third_party_integration', 'new_content', 'post_delivery_support'];
        $out = [];
        foreach ($keys as $k) {
            $out[$k] = isset($raw[$k]) ? strip_tags((string) $raw[$k]) : '';
        }
        return $out;
    }
}
