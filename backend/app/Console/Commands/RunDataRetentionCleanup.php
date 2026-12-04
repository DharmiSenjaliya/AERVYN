<?php

namespace App\Console\Commands;

use App\Services\DataRetentionService;
use Illuminate\Console\Command;

class RunDataRetentionCleanup extends Command
{
    protected $signature = 'privacy:cleanup {--dry-run : Report eligible records without modifying database or files} {--process-deletions : Execute matured account deletion requests past their grace period}';
    protected $description = 'Run configurable privacy retention cleanup safely with lock guard and audit logging';

    public function handle(): int
    {
        $dryRun = (bool) $this->option('dry-run');
        $processDeletions = (bool) $this->option('process-deletions');

        $report = DataRetentionService::execute($dryRun, $processDeletions, null);

        if (!$report['executed']) {
            $this->warn($report['reason']);
            return self::SUCCESS;
        }

        $modeLabel = $dryRun ? 'DRY-RUN' : 'LIVE';
        $this->info("[{$modeLabel}] Retention check completed at {$report['checked_at_utc']} (matured deletions: {$report['matured_deletions']})");
        foreach ($report['results'] as $row) {
            $this->line(" - {$row['category_key']}: {$row['status']} (affected={$row['affected']})");
        }

        return self::SUCCESS;
    }
}
