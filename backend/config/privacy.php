<?php

return [
    'policy_versions' => [
        'privacy_policy' => env('AERVYN_PRIVACY_POLICY_VERSION', '1.0.0-draft'),
        'terms_of_service' => env('AERVYN_TERMS_VERSION', '1.0.0-draft'),
        'cookie_policy' => env('AERVYN_COOKIE_POLICY_VERSION', '1.0.0-draft'),
    ],

    'consent_categories' => [
        'essential' => [
            'label' => 'Essential Account & Save Integrity',
            'required' => true,
            'description' => 'Required for Sanctum authentication, cloud save persistence, anti-cheat bounds, and abuse prevention.',
        ],
        'optional_analytics' => [
            'label' => 'Optional Gameplay & UX Analytics',
            'required' => false,
            'description' => 'Pseudonymous telemetry events used strictly to improve level pacing, puzzle clarity, and feature balance.',
        ],
        'marketing_communications' => [
            'label' => 'Optional Product & Release Updates',
            'required' => false,
            'description' => 'Optional announcements regarding expansion releases, seasonal events, and platform updates.',
        ],
    ],

    'exports' => [
        'disk' => 'local',
        'directory' => 'privacy_exports',
        'expiration_hours' => (int) env('AERVYN_EXPORT_EXPIRY_HOURS', 72),
    ],

    'deletion' => [
        'grace_period_days' => (int) env('AERVYN_DELETION_GRACE_DAYS', 14),
        'confirmation_phrase' => 'DELETE MY ACCOUNT',
    ],

    'retention_defaults' => [
        'expired_exports' => [
            'label' => 'Expired Personal Data Exports',
            'target_table_or_path' => 'data_export_jobs + storage/app/private/privacy_exports/',
            'retention_days' => 3,
            'action_type' => 'DELETE',
            'auto_cleanup_enabled' => true,
            'description' => 'Removes expired personal data export archives and marks jobs expired.',
        ],
        'expired_tokens_sessions' => [
            'label' => 'Expired Access Tokens & Stale Sessions',
            'target_table_or_path' => 'personal_access_tokens + sessions + password_reset_tokens',
            'retention_days' => 30,
            'action_type' => 'DELETE',
            'auto_cleanup_enabled' => true,
            'description' => 'Prunes expired Sanctum tokens, stale web sessions, and old password reset tokens.',
        ],
        'expired_demo_records' => [
            'label' => 'Temporary Demo Sessions & Expired Demo Tokens',
            'target_table_or_path' => 'buyer_demo_sessions + commercial_demo_telemetry + buyer_demo_access',
            'retention_days' => 90,
            'action_type' => 'DELETE',
            'auto_cleanup_enabled' => false,
            'description' => 'Deletes temporary public demo telemetry and expired/revoked demo sessions past retention window.',
        ],
        'telemetry_events' => [
            'label' => 'Gameplay Analytics Event User Pseudonymization',
            'target_table_or_path' => 'telemetry_events',
            'retention_days' => 365,
            'action_type' => 'ANONYMIZE',
            'auto_cleanup_enabled' => false,
            'description' => 'Unlinks user_id from telemetry_events older than retention threshold while preserving aggregate counts.',
        ],
        'resolved_error_logs' => [
            'label' => 'Resolved Application Error Logs',
            'target_table_or_path' => 'application_errors',
            'retention_days' => 180,
            'action_type' => 'DELETE',
            'auto_cleanup_enabled' => false,
            'description' => 'Deletes closed/resolved error diagnostics past retention threshold.',
        ],
        'support_privacy_audit_history' => [
            'label' => 'Support Tickets & Privacy Audit Trail',
            'target_table_or_path' => 'support_tickets + privacy_audit_logs',
            'retention_days' => 730,
            'action_type' => 'ANONYMIZE',
            'auto_cleanup_enabled' => false,
            'description' => 'Retains audit integrity references while anonymizing closed buyer contact info when requested or past policy.',
        ],
    ],

    'redacted_keys' => [
        'password',
        'password_confirmation',
        'current_password',
        'new_password',
        'token',
        'plain_token',
        'access_token',
        'refresh_token',
        'remember_token',
        'api_key',
        'apikey',
        'secret',
        'app_key',
        'authorization',
        'cookie',
        'set-cookie',
        'credit_card',
        'card_number',
        'cvv',
        'cvc',
        'private_key',
        'signature',
    ],
];
