<?php

namespace App\Http\Controllers;

use App\Models\AdminActivityLog;
use App\Models\SocialNotification;
use App\Models\SupportTicket;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class SupportTicketController extends Controller
{
    private const BLOCKED_EXTENSIONS = ['php', 'phtml', 'phar', 'exe', 'bat', 'cmd', 'sh', 'js', 'mjs', 'html', 'htm', 'svg'];
    private const ALLOWED_EXTENSIONS = ['jpg', 'jpeg', 'png', 'pdf', 'txt', 'log', 'json'];

    /**
     * Buyer/User Portal: list ONLY tickets owned by authenticated user (zero internal notes exposed).
     */
    public function myTickets(Request $request): JsonResponse
    {
        $tickets = SupportTicket::where('buyer_user_id', $request->user()->id)
            ->orderByDesc('updated_at')
            ->limit(50)
            ->get()
            ->map->toBuyerSafeArray();

        return response()->json([
            'success' => true,
            'categories' => SupportTicket::CATEGORIES,
            'priorities' => SupportTicket::PRIORITIES,
            'tickets' => $tickets,
        ]);
    }

    /**
     * Buyer/User Portal: create support ticket with optional sanitized attachment.
     * Never marks a ticket RESOLVED automatically.
     */
    public function store(Request $request): JsonResponse
    {
        $user = $request->user();
        $validated = $request->validate([
            'subject' => 'required|string|min:4|max:180',
            'category' => ['required', 'string', Rule::in(SupportTicket::CATEGORIES)],
            'priority' => ['nullable', 'string', Rule::in(SupportTicket::PRIORITIES)],
            'buyer_company' => 'nullable|string|max:160',
            'description' => 'required|string|min:10|max:5000',
            'attachment' => 'nullable|file|max:4096|mimes:jpg,jpeg,png,pdf,txt,log,json',
        ]);

        $attachmentData = $this->handleUpload($request);
        if (isset($attachmentData['error'])) {
            return response()->json(['success' => false, 'message' => $attachmentData['error']], 422);
        }

        $ticket = SupportTicket::create([
            'ticket_code' => SupportTicket::nextCode(),
            'buyer_user_id' => $user->id,
            'buyer_name' => $user->display_name ?: $user->name,
            'buyer_email' => $user->email,
            'buyer_company' => isset($validated['buyer_company']) ? strip_tags($validated['buyer_company']) : null,
            'subject' => strip_tags($validated['subject']),
            'category' => $validated['category'],
            'priority' => $validated['priority'] ?? 'P2',
            'description' => strip_tags($validated['description']),
            'attachment_path' => $attachmentData['path'] ?? null,
            'attachment_original_name' => $attachmentData['original_name'] ?? null,
            'attachment_mime' => $attachmentData['mime'] ?? null,
            'status' => 'OPEN',
            'request_classification' => 'Bug',
            'billing_assessment' => 'Included',
            'replies' => [],
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Support ticket created.',
            'ticket' => $ticket->toBuyerSafeArray(),
        ], 201);
    }

    /**
     * Buyer/User Portal: view single ticket strictly owned by caller (IDOR protected).
     */
    public function show(Request $request, int $id): JsonResponse
    {
        $ticket = SupportTicket::findOrFail($id);
        $user = $request->user();
        $isStaff = $user->hasRole('support_manager');
        if (!$isStaff && (int) $ticket->buyer_user_id !== (int) $user->id) {
            return response()->json(['success' => false, 'message' => 'Forbidden.'], 403);
        }

        return response()->json([
            'success' => true,
            'ticket' => $isStaff ? $ticket : $ticket->toBuyerSafeArray(),
        ]);
    }

    /**
     * Buyer/User Portal: post reply or update close/reopen on own ticket (cannot read internal_notes).
     */
    public function reply(Request $request, int $id): JsonResponse
    {
        $ticket = SupportTicket::findOrFail($id);
        $user = $request->user();
        $isStaff = $user->hasRole('support_manager');
        if (!$isStaff && (int) $ticket->buyer_user_id !== (int) $user->id) {
            return response()->json(['success' => false, 'message' => 'Forbidden.'], 403);
        }

        $validated = $request->validate([
            'message' => 'required|string|min:2|max:3000',
            'action' => 'nullable|in:reply,close,reopen',
        ]);

        $replies = is_array($ticket->replies) ? $ticket->replies : [];
        $replies[] = [
            'author_role' => $isStaff ? 'admin' : 'buyer',
            'author_name' => $user->display_name ?: $user->name,
            'message' => strip_tags($validated['message']),
            'created_at' => now()->toIso8601String(),
        ];
        $ticket->replies = array_slice($replies, -50);

        $action = $validated['action'] ?? 'reply';
        if ($action === 'close') {
            $ticket->status = 'CLOSED';
        } elseif ($action === 'reopen') {
            $ticket->status = 'OPEN';
            $ticket->resolved_at = null;
        } elseif (!$isStaff && $ticket->status === 'WAITING FOR BUYER') {
            $ticket->status = 'IN PROGRESS';
        }

        $ticket->save();

        return response()->json([
            'success' => true,
            'message' => 'Support thread updated.',
            'ticket' => $isStaff ? $ticket : $ticket->toBuyerSafeArray(),
        ]);
    }

    /**
     * Protected attachment download (admin or owning buyer only; outside webroot).
     */
    public function downloadAttachment(Request $request, int $id)
    {
        $ticket = SupportTicket::findOrFail($id);
        $user = $request->user();
        if (!$user->hasRole('support_manager') && (int) $ticket->buyer_user_id !== (int) $user->id) {
            return response()->json(['success' => false, 'message' => 'Forbidden.'], 403);
        }

        if (!$ticket->attachment_path || !Storage::disk('local')->exists($ticket->attachment_path)) {
            return response()->json(['success' => false, 'message' => 'Attachment not found.'], 404);
        }

        $safeName = preg_replace('/[^A-Za-z0-9._-]/', '_', (string) ($ticket->attachment_original_name ?: 'attachment.bin'));
        return Storage::disk('local')->download($ticket->attachment_path, $safeName);
    }

    /**
     * Admin Queue: list support tickets with real priority/status counts.
     */
    public function adminIndex(Request $request): JsonResponse
    {
        $query = SupportTicket::with('assignedAdmin:id,name,email')->latest('updated_at');

        if ($status = $request->query('status')) {
            if ($status !== 'all') {
                $query->where('status', $status);
            }
        }
        if ($priority = $request->query('priority')) {
            if ($priority !== 'all') {
                $query->where('priority', $priority);
            }
        }
        if ($category = $request->query('category')) {
            if ($category !== 'all') {
                $query->where('category', $category);
            }
        }
        if ($q = trim((string) $request->query('q', ''))) {
            $query->where(function ($sub) use ($q) {
                $sub->where('ticket_code', 'LIKE', "%{$q}%")
                    ->orWhere('subject', 'LIKE', "%{$q}%")
                    ->orWhere('buyer_company', 'LIKE', "%{$q}%")
                    ->orWhere('buyer_name', 'LIKE', "%{$q}%");
            });
        }

        $tickets = $query->paginate(25);

        return response()->json([
            'success' => true,
            'data' => $tickets->items(),
            'kpis' => [
                'total' => SupportTicket::count(),
                'open' => SupportTicket::whereIn('status', ['OPEN', 'IN PROGRESS', 'WAITING FOR BUYER', 'WAITING FOR DEVELOPMENT'])->count(),
                'p0_p1_open' => SupportTicket::whereIn('priority', ['P0', 'P1'])->whereNotIn('status', ['RESOLVED', 'CLOSED'])->count(),
                'waiting' => SupportTicket::whereIn('status', ['WAITING FOR BUYER', 'WAITING FOR DEVELOPMENT'])->count(),
                'resolved' => SupportTicket::whereIn('status', ['RESOLVED', 'CLOSED'])->count(),
            ],
            'pagination' => [
                'current_page' => $tickets->currentPage(),
                'last_page' => $tickets->lastPage(),
                'total' => $tickets->total(),
            ],
        ]);
    }

    /**
     * Admin Triage: assign, update priority/status, internal notes, buyer response, classification.
     */
    public function adminUpdate(Request $request, int $id): JsonResponse
    {
        $ticket = SupportTicket::findOrFail($id);

        $validated = $request->validate([
            'status' => ['required', 'string', Rule::in(SupportTicket::STATUSES)],
            'priority' => ['required', 'string', Rule::in(SupportTicket::PRIORITIES)],
            'assigned_admin_id' => 'nullable|integer|exists:users,id',
            'request_classification' => 'nullable|in:Bug,Maintenance,Configuration,Customization,New Feature',
            'billing_assessment' => 'nullable|in:Included,Paid,Requires Proposal',
            'internal_notes' => 'nullable|string|max:4000',
            'buyer_visible_response' => 'nullable|string|max:4000',
            'documentation_link' => 'nullable|string|max:255',
        ]);

        $oldStatus = $ticket->status;
        $oldResponse = $ticket->buyer_visible_response;

        $ticket->status = $validated['status'];
        $ticket->priority = $validated['priority'];
        if (array_key_exists('assigned_admin_id', $validated)) {
            $ticket->assigned_admin_id = $validated['assigned_admin_id'] ?? $request->user()?->id;
        }
        if (!empty($validated['request_classification'])) {
            $ticket->request_classification = $validated['request_classification'];
        }
        if (!empty($validated['billing_assessment'])) {
            $ticket->billing_assessment = $validated['billing_assessment'];
        }
        if (array_key_exists('internal_notes', $validated)) {
            $ticket->internal_notes = $validated['internal_notes'];
        }
        if (array_key_exists('buyer_visible_response', $validated)) {
            $ticket->buyer_visible_response = $validated['buyer_visible_response'] !== null
                ? strip_tags($validated['buyer_visible_response'])
                : null;
        }
        if (array_key_exists('documentation_link', $validated)) {
            $ticket->documentation_link = $validated['documentation_link'] !== null
                ? strip_tags($validated['documentation_link'])
                : null;
        }

        if (in_array($ticket->status, ['RESOLVED', 'CLOSED'], true) && !$ticket->resolved_at) {
            $ticket->resolved_at = now();
        } elseif (!in_array($ticket->status, ['RESOLVED', 'CLOSED'], true)) {
            $ticket->resolved_at = null;
        }

        $ticket->save();

        // Notify owning buyer account cleanly when buyer-visible response is newly posted/updated
        if ($ticket->buyer_user_id && !empty($ticket->buyer_visible_response) && $ticket->buyer_visible_response !== $oldResponse) {
            try {
                SocialNotification::create([
                    'user_id' => $ticket->buyer_user_id,
                    'type' => 'support_response',
                    'message' => "Support update on {$ticket->ticket_code}: {$ticket->subject} ({$ticket->status})",
                    'is_read' => false,
                ]);
            } catch (\Throwable) {
                // Non-fatal if social_notifications schema differs
            }
        }

        AdminActivityLog::log('SUPPORT_TICKET_UPDATED', 'support_ticket', (string) $ticket->id, [
            'ticket_code' => $ticket->ticket_code,
            'from_status' => $oldStatus,
            'to_status' => $ticket->status,
            'priority' => $ticket->priority,
            'classification' => $ticket->request_classification,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Support ticket updated cleanly.',
            'ticket' => $ticket->fresh('assignedAdmin:id,name,email'),
        ]);
    }

    private function handleUpload(Request $request): array
    {
        if (!$request->hasFile('attachment')) {
            return [];
        }

        $file = $request->file('attachment');
        $ext = strtolower($file->getClientOriginalExtension());
        if (in_array($ext, self::BLOCKED_EXTENSIONS, true) || !in_array($ext, self::ALLOWED_EXTENSIONS, true)) {
            return ['error' => 'Unsupported or unsafe attachment file type.'];
        }

        $original = basename((string) $file->getClientOriginalName());
        $storedPath = $file->storeAs(
            'private/support_attachments',
            Str::uuid()->toString() . '.' . $ext,
            'local'
        );

        return [
            'path' => $storedPath,
            'original_name' => $original,
            'mime' => $file->getMimeType(),
        ];
    }
}
