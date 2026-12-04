<?php

namespace App\Services;

/**
 * Redacts credentials, tokens, secrets, and authorization headers from logs and audit metadata.
 */
class PrivacyRedactionService
{
    public static function redactString(string $input): string
    {
        $patterns = [
            '/Bearer\s+[A-Za-z0-9\-\._~\+\/]+=*/i' => 'Bearer [REDACTED]',
            '/(password|password_confirmation|current_password|new_password|token|plain_token|secret|api_key|app_key|authorization|cookie)\s*[:=]\s*[^\s,;]+/i' => '$1=[REDACTED]',
            '/\b(?:\d[ -]*?){13,19}\b/' => '[REDACTED_CARD]',
        ];

        $out = $input;
        foreach ($patterns as $regex => $replacement) {
            $replaced = preg_replace($regex, $replacement, $out);
            if ($replaced !== null) {
                $out = $replaced;
            }
        }

        return $out;
    }

    public static function redactArray(array $data): array
    {
        $redactedKeys = array_map('strtolower', (array) config('privacy.redacted_keys', [
            'password', 'password_confirmation', 'current_password', 'new_password',
            'token', 'plain_token', 'access_token', 'refresh_token', 'remember_token',
            'api_key', 'apikey', 'secret', 'app_key', 'authorization', 'cookie',
            'set-cookie', 'credit_card', 'card_number', 'cvv', 'cvc', 'private_key', 'signature',
        ]));

        $clean = [];
        foreach ($data as $key => $value) {
            $lowerKey = strtolower((string) $key);
            $isSensitiveKey = false;
            foreach ($redactedKeys as $needle) {
                if ($lowerKey === $needle || str_contains($lowerKey, 'password') || str_contains($lowerKey, 'secret') || str_ends_with($lowerKey, '_token')) {
                    $isSensitiveKey = true;
                    break;
                }
            }

            if ($isSensitiveKey) {
                $clean[$key] = '[REDACTED]';
            } elseif (is_array($value)) {
                $clean[$key] = self::redactArray($value);
            } elseif (is_string($value)) {
                $clean[$key] = self::redactString($value);
            } else {
                $clean[$key] = $value;
            }
        }

        return $clean;
    }
}
