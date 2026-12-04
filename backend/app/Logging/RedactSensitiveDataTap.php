<?php

namespace App\Logging;

use App\Services\PrivacyRedactionService;
use Illuminate\Log\Logger;
use Monolog\LogRecord;

class RedactSensitiveDataTap
{
    public function __invoke(Logger $logger): void
    {
        foreach ($logger->getHandlers() as $handler) {
            $handler->pushProcessor(function (LogRecord $record): LogRecord {
                $redactedMessage = PrivacyRedactionService::redactString($record->message);
                $redactedContext = PrivacyRedactionService::redactArray($record->context);
                $redactedExtra = PrivacyRedactionService::redactArray($record->extra);

                return $record->with(
                    message: $redactedMessage,
                    context: $redactedContext,
                    extra: $redactedExtra
                );
            });
        }
    }
}
