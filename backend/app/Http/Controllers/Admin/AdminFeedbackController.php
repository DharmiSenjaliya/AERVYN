<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Feedback;
use App\Models\AdminActivityLog;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class AdminFeedbackController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'player_name' => 'required|string|max:100',
            'player_email' => 'required|email|max:150',
            'category' => 'required|in:bug,gameplay,feature,performance,audio,visual,graphics,account,general,other',
            'subject' => 'required|string|max:150',
            'message' => 'required|string|max:3000',
            'device_info' => 'nullable|string|max:300',
            'screenshot_url' => 'nullable|string|max:255',
        ]);

        $feedback = Feedback::create([
            'user_id' => $request->user('sanctum')?->id,
            'player_name' => $validated['player_name'],
            'player_email' => $validated['player_email'],
            'category' => $validated['category'],
            'subject' => $validated['subject'],
            'message' => $validated['message'],
            'device_info' => $validated['device_info'] ?? substr((string) $request->userAgent(), 0, 280),
            'screenshot_url' => $validated['screenshot_url'] ?? null,
            'priority' => 'medium',
            'status' => 'new',
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Feedback submitted successfully. Thank you for helping us improve Aervyn!',
            'ticket_id' => $feedback->id,
        ], 201);
    }

    /**
     * Authenticated player: view only their own submitted feedback tickets (read-only status).
     */
    public function myTickets(Request $request): JsonResponse
    {
        $tickets = Feedback::where('user_id', $request->user()->id)
            ->orderByDesc('created_at')
            ->limit(25)
            ->get(['id', 'category', 'subject', 'message', 'status', 'priority', 'known_bug_ref', 'created_at', 'resolved_at']);

        return response()->json([
            'success' => true,
            'tickets' => $tickets,
        ]);
    }

    /**
     * Authenticated player: submit feedback tied strictly to current user (cannot override admin status/priority).
     */
    public function storePlayerFeedback(Request $request): JsonResponse
    {
        $user = $request->user();
        $validated = $request->validate([
            'category' => 'required|in:bug,gameplay,feature,performance,audio,visual,graphics,account,general,other',
            'subject' => 'required|string|max:150',
            'message' => 'required|string|max:3000',
            'device_info' => 'nullable|string|max:300',
        ]);

        $feedback = Feedback::create([
            'user_id' => $user->id,
            'player_name' => $user->display_name ?: $user->name,
            'player_email' => $user->email,
            'category' => $validated['category'],
            'subject' => $validated['subject'],
            'message' => $validated['message'],
            'device_info' => $validated['device_info'] ?? substr((string) $request->userAgent(), 0, 280),
            'priority' => 'medium',
            'status' => 'new',
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Feedback ticket submitted successfully.',
            'ticket' => $feedback->only(['id', 'category', 'subject', 'status', 'priority', 'created_at']),
        ], 201);
    }

    public function index(Request $request): JsonResponse
    {
        $query = Feedback::with('user:id,name');

        if ($status = $request->input('status')) {
            $query->where('status', $status);
        }

        if ($category = $request->input('category')) {
            $query->where('category', $category);
        }

        if ($priority = $request->input('priority')) {
            $query->where('priority', $priority);
        }

        if ($search = $request->input('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('subject', 'like', "%{$search}%")
                  ->orWhere('message', 'like', "%{$search}%")
                  ->orWhere('known_bug_ref', 'like', "%{$search}%")
                  ->orWhere('player_name', 'like', "%{$search}%");
            });
        }

        $perPage = min((int) $request->input('per_page', 15), 100);
        $feedbacks = $query->orderByDesc('created_at')->paginate($perPage);

        return response()->json([
            'success' => true,
            'feedbacks' => $feedbacks,
        ]);
    }

    public function update(Request $request, $id): JsonResponse
    {
        $feedback = Feedback::find($id);

        if (!$feedback) {
            return response()->json([
                'success' => false,
                'message' => 'Feedback record not found.'
            ], 404);
        }

        $validated = $request->validate([
            'status' => 'required|in:new,under_review,in_progress,resolved,closed,duplicate,rejected',
            'priority' => 'nullable|in:low,medium,high,critical',
            'admin_notes' => 'nullable|string|max:2000',
            'known_bug_ref' => 'nullable|string|max:80',
        ]);

        $oldStatus = $feedback->status;
        $feedback->status = $validated['status'];
        if (!empty($validated['priority'])) {
            $feedback->priority = $validated['priority'];
        }
        if (array_key_exists('admin_notes', $validated)) {
            $feedback->admin_notes = $validated['admin_notes'];
        }
        if (array_key_exists('known_bug_ref', $validated)) {
            $feedback->known_bug_ref = $validated['known_bug_ref'];
        }

        if (in_array($validated['status'], ['resolved', 'closed', 'duplicate'], true) && !$feedback->resolved_at) {
            $feedback->resolved_at = now();
        } elseif (!in_array($validated['status'], ['resolved', 'closed', 'duplicate'], true)) {
            $feedback->resolved_at = null;
        }

        $feedback->save();

        AdminActivityLog::log(
            'update_feedback',
            'Feedback',
            (string) $feedback->id,
            [
                'ticket_id' => $feedback->id,
                'old_status' => $oldStatus,
                'new_status' => $feedback->status,
                'priority' => $feedback->priority,
                'known_bug_ref' => $feedback->known_bug_ref,
            ]
        );

        return response()->json([
            'success' => true,
            'message' => 'Feedback ticket updated successfully.',
            'feedback' => $feedback,
        ]);
    }
}
