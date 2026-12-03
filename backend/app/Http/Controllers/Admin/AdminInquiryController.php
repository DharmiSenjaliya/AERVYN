<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\BuyerInquiry;
use App\Models\CommercialDemoTelemetry;
use App\Models\AdminActivityLog;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Symfony\Component\HttpFoundation\StreamedResponse;

class AdminInquiryController extends Controller
{
    /**
     * List buyer inquiries with pagination, priority, and filters.
     */
    public function index(Request $request): JsonResponse
    {
        $status = $request->query('status');
        $priority = $request->query('priority');
        $type = $request->query('type');
        $search = trim($request->query('q', ''));

        $query = BuyerInquiry::latest();

        if ($status && $status !== 'all') {
            $query->where('status', $status);
        }

        if ($priority && $priority !== 'all') {
            $query->where('priority', $priority);
        }

        if ($type && $type !== 'all') {
            $query->where('inquiry_type', $type);
        }

        if ($search) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'LIKE', "%{$search}%")
                  ->orWhere('email', 'LIKE', "%{$search}%")
                  ->orWhere('company', 'LIKE', "%{$search}%")
                  ->orWhere('country', 'LIKE', "%{$search}%")
                  ->orWhere('phone', 'LIKE', "%{$search}%")
                  ->orWhere('message', 'LIKE', "%{$search}%");
            });
        }

        $inquiries = $query->paginate(25);

        // Demo telemetry summary
        $totalDemos = CommercialDemoTelemetry::count();
        $completedDemos = CommercialDemoTelemetry::where('completed', true)->count();
        $demoCompletionRate = $totalDemos > 0 ? round(($completedDemos / $totalDemos) * 100, 1) : 0;

        return response()->json([
            'success' => true,
            'status' => 'success',
            'data' => $inquiries->items(),
            'pagination' => [
                'current_page' => $inquiries->currentPage(),
                'last_page' => $inquiries->lastPage(),
                'total' => $inquiries->total(),
            ],
            'kpis' => [
                'total' => BuyerInquiry::count(),
                'new' => BuyerInquiry::where('status', 'new')->count(),
                'contacted' => BuyerInquiry::where('status', 'contacted')->count(),
                'qualified' => BuyerInquiry::where('status', 'qualified')->count(),
                'demo_scheduled' => BuyerInquiry::where('status', 'demo_scheduled')->count(),
                'demo_completed' => BuyerInquiry::where('status', 'demo_completed')->count(),
                'discussion' => BuyerInquiry::where('status', 'discussion')->count(),
                'demo_sent' => BuyerInquiry::where('status', 'demo_sent')->count(),
                'proposal_sent' => BuyerInquiry::where('status', 'proposal_sent')->count(),
                'negotiation' => BuyerInquiry::where('status', 'negotiation')->count(),
                'won' => BuyerInquiry::where('status', 'won')->count(),
                'lost' => BuyerInquiry::where('status', 'lost')->count(),
                'on_hold' => BuyerInquiry::where('status', 'on_hold')->count(),
                'archived' => BuyerInquiry::where('status', 'archived')->count(),
                'closed' => BuyerInquiry::where('status', 'closed')->count(),
                'active_followups' => BuyerInquiry::whereNotNull('follow_up_date')
                    ->whereNotIn('status', ['won', 'lost', 'archived', 'closed'])
                    ->count(),
                'urgent_priority' => BuyerInquiry::where('priority', 'urgent')->count(),
                'high_priority' => BuyerInquiry::where('priority', 'high')->count(),
            ],
            'demo_stats' => [
                'total_demos' => $totalDemos,
                'completed_demos' => $completedDemos,
                'completion_rate_percent' => $demoCompletionRate,
            ]
        ]);
    }

    /**
     * Show single inquiry detail
     */
    public function show($id): JsonResponse
    {
        $inquiry = BuyerInquiry::findOrFail($id);

        return response()->json([
            'success' => true,
            'data' => $inquiry,
        ]);
    }

    /**
     * Update inquiry status, priority, and CRM notes.
     */
    public function update(Request $request, $id): JsonResponse
    {
        $request->validate([
            'status' => 'required|in:new,contacted,qualified,demo_scheduled,demo_completed,proposal_sent,discussion,demo_sent,negotiation,won,lost,on_hold,archived,closed',
            'priority' => 'nullable|in:low,medium,high,urgent',
            'buyer_type' => 'nullable|in:game_studio,publisher,white_label_buyer,licensing_buyer,dev_company,investor_partner,other',
            'expected_timeline' => 'nullable|string|max:64',
            'decision_maker_status' => 'nullable|in:decision_maker,evaluator,influencer,unknown',
            'hosting_preference' => 'nullable|in:vps,managed_hosting,private_infra,undecided',
            'admin_notes' => 'nullable|string|max:3000',
            'follow_up_date' => 'nullable|date',
            'demo_scheduled_at' => 'nullable|date',
            'proposal_sent_at' => 'nullable|date',
            'decision_date' => 'nullable|date',
            'follow_up_notes' => 'nullable|string|max:2000',
        ]);

        $inquiry = BuyerInquiry::findOrFail($id);
        $oldStatus = $inquiry->status;
        $inquiry->status = $request->status;
        if ($request->has('priority') && $request->priority) {
            $inquiry->priority = $request->priority;
        }
        foreach (['buyer_type', 'expected_timeline', 'decision_maker_status', 'hosting_preference'] as $field) {
            if ($request->exists($field)) {
                $inquiry->{$field} = $request->input($field);
            }
        }
        $inquiry->assigned_admin_id = $request->user()?->id;
        $inquiry->admin_notes = $request->admin_notes;
        $inquiry->follow_up_date = $request->follow_up_date;
        foreach (['demo_scheduled_at', 'proposal_sent_at', 'decision_date'] as $dateField) {
            if ($request->exists($dateField)) {
                $inquiry->{$dateField} = $request->input($dateField);
            }
        }
        $inquiry->follow_up_notes = $request->follow_up_notes;
        if (in_array($request->status, ['contacted', 'qualified', 'demo_scheduled', 'demo_completed', 'proposal_sent', 'discussion', 'demo_sent', 'negotiation', 'won', 'lost'], true)) {
            $inquiry->last_contacted_at = now();
        }
        if ($request->status === 'proposal_sent' && empty($inquiry->proposal_sent_at)) {
            $inquiry->proposal_sent_at = now()->toDateString();
        }

        $qualData = BuyerInquiry::computeQualificationScore($inquiry->toArray());
        $inquiry->qualification_score = $qualData['score'];
        $inquiry->qualification_breakdown = $qualData;

        $history = is_array($inquiry->status_history) ? $inquiry->status_history : [];
        $history[] = [
            'from_status' => $oldStatus,
            'to_status' => $inquiry->status,
            'priority' => $inquiry->priority,
            'changed_by' => $request->user()?->name ?? 'Admin',
            'changed_at' => now()->toIso8601String(),
        ];
        $inquiry->status_history = array_slice($history, -20);
        $inquiry->save();

        AdminActivityLog::log(
            $oldStatus !== $inquiry->status ? 'BUYER_LEAD_STATUS_CHANGED' : 'BUYER_LEAD_UPDATED',
            'buyer_inquiry',
            (string) $inquiry->id,
            [
                'from_status' => $oldStatus,
                'status' => $inquiry->status,
                'priority' => $inquiry->priority,
                'qualification_score' => $inquiry->qualification_score,
                'company' => $inquiry->company,
                'type' => $inquiry->inquiry_type,
            ]
        );

        return response()->json([
            'success' => true,
            'status' => 'success',
            'message' => 'Buyer inquiry updated successfully.',
            'data' => $inquiry,
        ]);
    }

    /**
     * Export buyer inquiries as safe CSV
     */
    public function exportCsv(Request $request): StreamedResponse
    {
        $headers = [
            'Content-Type' => 'text/csv',
            'Content-Disposition' => 'attachment; filename="aervyn_buyer_leads_' . date('Y-m-d') . '.csv"',
            'Pragma' => 'no-cache',
            'Cache-Control' => 'must-revalidate, post-check=0, pre-check=0',
            'Expires' => '0',
        ];

        AdminActivityLog::log('EXPORT_BUYER_LEADS', 'buyer_inquiry', null, ['date' => date('Y-m-d')]);

        return response()->stream(function () {
            $handle = fopen('php://output', 'w');
            fputcsv($handle, ['ID', 'Date', 'Name', 'Email', 'Phone', 'Company', 'Country', 'Inquiry Type', 'Budget Range', 'Preferred Contact', 'Status', 'Priority', 'Follow Up Date', 'Admin Notes']);

            BuyerInquiry::chunk(100, function ($leads) use ($handle) {
                foreach ($leads as $lead) {
                    fputcsv($handle, [
                        $lead->id,
                        $lead->created_at->format('Y-m-d H:i'),
                        $lead->name,
                        $lead->email,
                        $lead->phone ?? '',
                        $lead->company ?? '',
                        $lead->country ?? '',
                        $lead->inquiry_type,
                        $lead->budget_range ?? '',
                        $lead->preferred_contact ?? 'email',
                        $lead->status,
                        $lead->priority,
                        $lead->follow_up_date ? $lead->follow_up_date->format('Y-m-d') : '',
                        str_replace(["\r", "\n"], ' ', $lead->admin_notes ?? ''),
                    ]);
                }
            });

            fclose($handle);
        }, 200, $headers);
    }

    /**
     * Get commercial conversion telemetry & factual B2B pipeline analytics.
     */
    public function analytics(): JsonResponse
    {
        $totalDemos = CommercialDemoTelemetry::count();
        $completedDemos = CommercialDemoTelemetry::where('completed', true)->count();
        $m1 = CommercialDemoTelemetry::where('milestone_step', '>=', 1)->count();
        $m2 = CommercialDemoTelemetry::where('milestone_step', '>=', 2)->count();
        $m3 = CommercialDemoTelemetry::where('milestone_step', '>=', 3)->count();

        $hubSessions = \App\Models\BuyerDemoSession::count();
        $hubCompleted = \App\Models\BuyerDemoSession::whereNotNull('completed_at')->count();
        $recentHubSessions = \App\Models\BuyerDemoSession::select('sections_viewed')
            ->whereNotNull('sections_viewed')
            ->limit(250)
            ->get();
        $popularSections = [];
        foreach ($recentHubSessions as $sess) {
            foreach (($sess->sections_viewed ?? []) as $sec) {
                $popularSections[$sec] = ($popularSections[$sec] ?? 0) + 1;
            }
        }
        arsort($popularSections);

        $byType = BuyerInquiry::selectRaw('inquiry_type, count(*) as count')
            ->groupBy('inquiry_type')
            ->pluck('count', 'inquiry_type');

        $byBuyerType = BuyerInquiry::selectRaw("COALESCE(buyer_type, 'unspecified') as buyer_type, count(*) as count")
            ->groupBy('buyer_type')
            ->pluck('count', 'buyer_type');

        $byPackage = BuyerInquiry::selectRaw("COALESCE(interested_package, 'Unspecified') as package_name, count(*) as count")
            ->groupBy('interested_package')
            ->pluck('count', 'package_name');

        $byStatus = BuyerInquiry::selectRaw('status, count(*) as count')
            ->groupBy('status')
            ->pluck('count', 'status');

        $byPriority = BuyerInquiry::selectRaw('priority, count(*) as count')
            ->groupBy('priority')
            ->pluck('count', 'priority');

        $leadsOverTime = BuyerInquiry::selectRaw('DATE(created_at) as date, count(*) as count')
            ->where('created_at', '>=', now()->subDays(14))
            ->groupBy('date')
            ->orderBy('date')
            ->get();

        $totalInquiries = BuyerInquiry::count();
        $inquiryConversionPct = $hubSessions > 0 ? round(($totalInquiries / $hubSessions) * 100, 1) : 0;

        return response()->json([
            'success' => true,
            'label' => 'Product / Demo Analytics (Observed Database Records Only)',
            'demo_funnel' => [
                'total_starts' => $totalDemos,
                'milestone_1_fragment' => $m1,
                'milestone_2_puzzle' => $m2,
                'milestone_3_portal' => $m3,
                'completions' => $completedDemos,
                'completion_rate' => $totalDemos > 0 ? round(($completedDemos / $totalDemos) * 100, 1) : 0,
            ],
            'presentation_analytics' => [
                'demo_sessions' => $hubSessions,
                'demo_completed' => $hubCompleted,
                'demo_completion_rate' => $hubSessions > 0 ? round(($hubCompleted / $hubSessions) * 100, 1) : 0,
                'popular_sections' => array_slice($popularSections, 0, 10, true),
                'total_inquiries' => $totalInquiries,
                'inquiry_vs_session_ratio_pct' => $inquiryConversionPct,
            ],
            'leads_over_time' => $leadsOverTime,
            'leads_by_type' => $byType,
            'leads_by_buyer_type' => $byBuyerType,
            'leads_by_package' => $byPackage,
            'leads_by_status' => $byStatus,
            'leads_by_priority' => $byPriority,
        ]);
    }
}
