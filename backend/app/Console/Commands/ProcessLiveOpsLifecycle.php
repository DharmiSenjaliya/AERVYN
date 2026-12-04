<?php

namespace App\Console\Commands;

use App\Models\EventNotification;
use App\Models\LiveEvent;
use App\Models\LiveSeason;
use App\Services\LiveEventProgressionService;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Cache;

class ProcessLiveOpsLifecycle extends Command
{
    protected $signature = 'live-ops:tick';
    protected $description = 'Authoritatively transition scheduled/active/completed UTC Live Ops events and seasons';

    public function handle(): int
    {
        $nowUtc = now('UTC');
        $activated = 0;
        $completed = 0;
        $endingNotified = 0;

        // 1. Scheduled -> Active
        $toActivate = LiveEvent::where('status', 'scheduled')
            ->whereNotNull('starts_at')
            ->where('starts_at', '<=', $nowUtc)
            ->whereHas('challenges', fn ($q) => $q->where('is_active', true))
            ->get();

        foreach ($toActivate as $ev) {
            $ev->status = 'active';
            $ev->save();
            $activated++;

            EventNotification::create([
                'user_id' => null,
                'event_id' => $ev->id,
                'type' => 'event_started',
                'title' => "{$ev->name} IS NOW ACTIVE",
                'message' => $ev->description,
                'created_at' => $nowUtc,
            ]);

            LiveEventProgressionService::logAudit(null, 'EVENT_PUBLISHED', 'LiveEvent', (string) $ev->id, ['status' => 'scheduled'], ['status' => 'active']);
        }

        // 2. Active -> Completed when UTC end timestamp passes
        $toComplete = LiveEvent::where('status', 'active')
            ->whereNotNull('ends_at')
            ->where('ends_at', '<', $nowUtc)
            ->get();

        foreach ($toComplete as $ev) {
            $ev->status = 'completed';
            $ev->save();
            $completed++;

            LiveEventProgressionService::logAudit(null, 'EVENT_COMPLETED', 'LiveEvent', (string) $ev->id, ['status' => 'active'], ['status' => 'completed']);
        }

        // 3. Ending soon notices (within 24h, deduplicated per event)
        $endingSoon = LiveEvent::where('status', 'active')
            ->whereNotNull('ends_at')
            ->whereBetween('ends_at', [$nowUtc, $nowUtc->copy()->addHours(24)])
            ->get();

        foreach ($endingSoon as $ev) {
            $alreadySent = EventNotification::where('event_id', $ev->id)
                ->where('type', 'event_ending_soon')
                ->whereNull('user_id')
                ->exists();
            if (!$alreadySent) {
                EventNotification::create([
                    'user_id' => null,
                    'event_id' => $ev->id,
                    'type' => 'event_ending_soon',
                    'title' => "{$ev->name} ENDS SOON",
                    'message' => "{$ev->name} ends within 24 hours. Complete remaining challenges before closure.",
                    'created_at' => $nowUtc,
                ]);
                $endingNotified++;
            }
        }

        // 4. Close expired active seasons & mark historical records immutable
        LiveSeason::where('status', 'active')
            ->whereNotNull('ends_at')
            ->where('ends_at', '<', $nowUtc)
            ->update(['status' => 'completed', 'is_immutable' => true]);

        try {
            Cache::put('aervyn_scheduler_heartbeat', $nowUtc->toIso8601String(), 1800);
        } catch (\Throwable) {
            // Non-blocking heartbeat update
        }

        $this->info("LiveOps tick complete: activated={$activated}, completed={$completed}, ending_notified={$endingNotified}");
        return Command::SUCCESS;
    }
}
