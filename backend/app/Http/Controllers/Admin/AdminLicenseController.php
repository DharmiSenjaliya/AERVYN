<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdminActivityLog;
use App\Models\CommercialLicense;
use App\Models\CommercialLicenseAuditLog;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Commercial Licensing & Buyer Handover Controller (Admin-Only)
 *
 * Manages commercial licensing records, handover milestones, and audit logs.
 * Never exposed publicly and never enforces intrusive phone-home DRM against
 * legitimate offline buyer installations.
 */
class AdminLicenseController extends Controller
{
    public const LICENSING_MODELS = [
        [
            'key' => 'full_ownership',
            'label' => 'Full Source-Code Ownership Transfer',
            'summary' => 'Seller assigns copyright/ownership of original AERVYN custom source & brand assets per executed IP assignment agreement.',
            'source_code_included' => true,
            'modification_permitted' => true,
            'redistribution_permitted' => true,
            'exclusivity' => 'Exclusive to acquiring buyer',
            'third_party_note' => 'Third-party OSS libraries (MIT/ISC/BSD/Apache) and GSAP Standard terms remain governed by their respective licenses.',
            'support_default' => 'Transition handover window per written agreement; ongoing engineering excluded unless separately contracted.',
        ],
        [
            'key' => 'non_exclusive',
            'label' => 'Non-Exclusive Commercial License',
            'summary' => 'Buyer receives commercial rights to operate/publish under agreed terms while Seller retains IP ownership and may license to others.',
            'source_code_included' => true,
            'modification_permitted' => true,
            'redistribution_permitted' => false,
            'exclusivity' => 'Non-exclusive',
            'third_party_note' => 'Buyer must preserve open-source copyright notices and adhere to GSAP licensing rules for monetization.',
            'support_default' => 'Installation assistance during acceptance period; major custom changes excluded unless agreed.',
        ],
        [
            'key' => 'exclusive',
            'label' => 'Exclusive Commercial License',
            'summary' => 'Seller grants exclusive commercial exploitation rights for an agreed territory, channel, or term without necessarily transferring underlying copyright.',
            'source_code_included' => true,
            'modification_permitted' => true,
            'redistribution_permitted' => false,
            'exclusivity' => 'Exclusive within agreed scope/term',
            'third_party_note' => 'Open-source packages and unverified template leftovers remain outside exclusive ownership claims.',
            'support_default' => 'Defined handover support & optional SLA schedule per written contract.',
        ],
        [
            'key' => 'white_label',
            'label' => 'White-Label Commercial License',
            'summary' => 'Buyer receives configurable product rebranding rights (name, logo, colors, footer, landing/menu branding) without resale of standalone source.',
            'source_code_included' => false,
            'modification_permitted' => false,
            'redistribution_permitted' => false,
            'exclusivity' => 'Non-exclusive unless specified',
            'third_party_note' => 'Original AERVYN mark remains Seller IP when white-label defaults are restored; GSAP terms apply to end-user access.',
            'support_default' => 'Deployment & branding configuration verification; core gameplay customization excluded unless agreed.',
        ],
        [
            'key' => 'custom',
            'label' => 'Custom Negotiated Arrangement',
            'summary' => 'Bespoke scope defining source access, territory, white-label scope, deployment count, and custom SLA terms by written contract.',
            'source_code_included' => true,
            'modification_permitted' => true,
            'redistribution_permitted' => false,
            'exclusivity' => 'As specified in contract schedule',
            'third_party_note' => 'Subject to full THIRD_PARTY_ASSET_LICENSE_AUDIT and DEPENDENCY_LICENSE_MANIFEST disclosures.',
            'support_default' => 'Defined explicitly in executed agreement schedule.',
        ],
    ];

    public function index(Request $request): JsonResponse
    {
        $status = $request->query('status');
        $type = $request->query('license_type');
        $search = trim((string) $request->query('q', ''));

        $query = CommercialLicense::latest('id');

        if ($status && $status !== 'all') {
            $query->where('status', $status);
        }

        if ($type && $type !== 'all') {
            $query->where('license_type', $type);
        }

        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('license_code', 'LIKE', "%{$search}%")
                    ->orWhere('buyer_company', 'LIKE', "%{$search}%")
                    ->orWhere('buyer_contact_name', 'LIKE', "%{$search}%")
                    ->orWhere('buyer_email', 'LIKE', "%{$search}%")
                    ->orWhere('purchase_reference', 'LIKE', "%{$search}%")
                    ->orWhere('agreement_reference', 'LIKE', "%{$search}%");
            });
        }

        $licenses = $query->paginate(25);

        return response()->json([
            'success' => true,
            'data' => $licenses->items(),
            'pagination' => [
                'current_page' => $licenses->currentPage(),
                'last_page' => $licenses->lastPage(),
                'total' => $licenses->total(),
            ],
            'kpis' => [
                'total' => CommercialLicense::count(),
                'active' => CommercialLicense::where('status', 'active')->count(),
                'draft' => CommercialLicense::where('status', 'draft')->count(),
                'suspended' => CommercialLicense::where('status', 'suspended')->count(),
                'revoked' => CommercialLicense::where('status', 'revoked')->count(),
                'handover_accepted' => CommercialLicense::where('handover_status', 'accepted')->count(),
            ],
            'licensing_models' => self::LICENSING_MODELS,
            'product_metadata' => [
                'product_name' => 'AERVYN: ECHOES OF TIME',
                'product_version' => (string) config('app.version', '1.1.2'),
                'official_logo' => '/assets/aervyn-logo.png',
                'offline_behavior' => 'Offline & self-hosted installations remain 100% functional without phone-home verification checks. License records here serve seller administrative tracking and contractual governance only.',
            ],
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $this->validateLicensePayload($request);
        $licenseCode = $this->generateUniqueLicenseCode($validated['license_type']);

        $license = CommercialLicense::create([
            ...$validated,
            'license_code' => $licenseCode,
            'created_by' => $request->user()?->id,
        ]);

        CommercialLicenseAuditLog::record($license->id, 'created', [
            'license_code' => $license->license_code,
            'buyer_company' => $license->buyer_company,
            'license_type' => $license->license_type,
            'status' => $license->status,
            'handover_status' => $license->handover_status,
        ]);

        AdminActivityLog::log(
            'create_commercial_license',
            'CommercialLicense',
            (string) $license->id,
            ['license_code' => $license->license_code, 'license_type' => $license->license_type]
        );

        return response()->json([
            'success' => true,
            'message' => 'Commercial license record created.',
            'data' => $license,
        ], 201);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $license = CommercialLicense::findOrFail($id);
        $validated = $this->validateLicensePayload($request);

        $before = $license->only(array_keys($validated));
        $license->update($validated);

        CommercialLicenseAuditLog::record($license->id, 'updated', [
            'before' => $before,
            'after' => $validated,
        ]);

        AdminActivityLog::log(
            'update_commercial_license',
            'CommercialLicense',
            (string) $license->id,
            ['license_code' => $license->license_code, 'status' => $license->status]
        );

        return response()->json([
            'success' => true,
            'message' => 'Commercial license record updated.',
            'data' => $license->fresh(),
        ]);
    }

    public function updateStatus(Request $request, int $id): JsonResponse
    {
        $license = CommercialLicense::findOrFail($id);

        $validated = $request->validate([
            'status' => ['sometimes', 'required', Rule::in(CommercialLicense::STATUSES)],
            'handover_status' => ['sometimes', 'required', Rule::in(CommercialLicense::HANDOVER_STATUSES)],
            'reason' => 'nullable|string|max:500',
        ]);

        if (empty($validated['status']) && empty($validated['handover_status'])) {
            return response()->json([
                'success' => false,
                'message' => 'At least one of status or handover_status is required.',
            ], 422);
        }

        if (in_array($validated['status'] ?? '', ['suspended', 'revoked'], true) && empty(trim((string) ($validated['reason'] ?? '')))) {
            return response()->json([
                'success' => false,
                'message' => 'A contractual reason is required when suspending or revoking a commercial license.',
            ], 422);
        }

        $previousStatus = $license->status;
        $previousHandover = $license->handover_status;

        if (!empty($validated['status'])) {
            $license->status = $validated['status'];
        }
        if (!empty($validated['handover_status'])) {
            $license->handover_status = $validated['handover_status'];
        }
        $license->save();

        CommercialLicenseAuditLog::record($license->id, 'status_changed', [
            'from_status' => $previousStatus,
            'to_status' => $license->status,
            'from_handover_status' => $previousHandover,
            'to_handover_status' => $license->handover_status,
            'reason' => $validated['reason'] ?? null,
        ]);

        AdminActivityLog::log(
            'change_commercial_license_status',
            'CommercialLicense',
            (string) $license->id,
            ['license_code' => $license->license_code, 'to_status' => $license->status, 'to_handover_status' => $license->handover_status]
        );

        return response()->json([
            'success' => true,
            'message' => 'Commercial license status updated.',
            'data' => $license->fresh(),
        ]);
    }

    public function history(int $id): JsonResponse
    {
        $license = CommercialLicense::findOrFail($id);
        $logs = $license->auditLogs()->limit(100)->get();

        return response()->json([
            'success' => true,
            'license' => $license,
            'history' => $logs,
        ]);
    }

    public function export(Request $request): StreamedResponse
    {
        $status = $request->query('status');
        $query = CommercialLicense::latest('id');
        if ($status && $status !== 'all') {
            $query->where('status', $status);
        }

        $records = $query->get();

        AdminActivityLog::log(
            'export_commercial_licenses',
            'CommercialLicense',
            'csv',
            ['count' => $records->count()]
        );

        return response()->streamDownload(function () use ($records) {
            $out = fopen('php://output', 'w');
            fputcsv($out, [
                'License Code',
                'Buyer Company',
                'Contact Name',
                'Contact Email',
                'License Type',
                'Product Version',
                'Purchase Reference',
                'Agreement Reference',
                'Issued Date',
                'Expiry Date',
                'Permitted Deployments',
                'White-Label Permitted',
                'Source Code Included',
                'Redistribution Permitted',
                'Exclusivity Granted',
                'Status',
                'Handover Status',
            ]);

            foreach ($records as $lic) {
                fputcsv($out, [
                    $this->safeCsvCell($lic->license_code),
                    $this->safeCsvCell($lic->buyer_company),
                    $this->safeCsvCell($lic->buyer_contact_name ?? ''),
                    $this->safeCsvCell($lic->buyer_email),
                    $this->safeCsvCell($lic->license_type),
                    $this->safeCsvCell($lic->product_version),
                    $this->safeCsvCell($lic->purchase_reference ?? ''),
                    $this->safeCsvCell($lic->agreement_reference ?? ''),
                    $this->safeCsvCell(optional($lic->issued_at)->format('Y-m-d') ?? ''),
                    $this->safeCsvCell(optional($lic->expires_at)->format('Y-m-d') ?? 'Perpetual/None'),
                    (string) $lic->permitted_deployments,
                    $lic->white_label_permitted ? 'Yes' : 'No',
                    $lic->source_code_included ? 'Yes' : 'No',
                    $lic->redistribution_permitted ? 'Yes' : 'No',
                    $lic->exclusivity_granted ? 'Yes' : 'No',
                    $this->safeCsvCell($lic->status),
                    $this->safeCsvCell($lic->handover_status),
                ]);
            }

            fclose($out);
        }, 'aervyn-commercial-licenses-' . date('Ymd-His') . '.csv', [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ]);
    }

    private function validateLicensePayload(Request $request): array
    {
        return $request->validate([
            'buyer_company' => 'required|string|max:160',
            'buyer_contact_name' => 'nullable|string|max:120',
            'buyer_email' => 'required|email|max:160',
            'license_type' => ['required', Rule::in(CommercialLicense::LICENSE_TYPES)],
            'product_version' => 'required|string|max:32',
            'purchase_reference' => 'nullable|string|max:120',
            'issued_at' => 'nullable|date',
            'expires_at' => 'nullable|date|after_or_equal:issued_at',
            'permitted_deployments' => 'required|integer|min:1|max:10000',
            'white_label_permitted' => 'required|boolean',
            'source_code_included' => 'required|boolean',
            'redistribution_permitted' => 'required|boolean',
            'exclusivity_granted' => 'required|boolean',
            'status' => ['required', Rule::in(CommercialLicense::STATUSES)],
            'handover_status' => ['required', Rule::in(CommercialLicense::HANDOVER_STATUSES)],
            'agreement_reference' => 'nullable|string|max:160',
            'internal_notes' => 'nullable|string|max:2000',
        ]);
    }

    private function generateUniqueLicenseCode(string $type): string
    {
        $prefix = match ($type) {
            'full_ownership' => 'OWN',
            'exclusive' => 'EXC',
            'white_label' => 'WHL',
            'custom' => 'CUS',
            default => 'NEX',
        };

        do {
            $candidate = 'AERVYN-' . $prefix . '-' . date('Y') . '-' . strtoupper(Str::random(6));
        } while (CommercialLicense::where('license_code', $candidate)->exists());

        return $candidate;
    }

    private function safeCsvCell(string $value): string
    {
        if ($value !== '' && in_array($value[0], ['=', '+', '-', '@', "\t", "\r"], true)) {
            return "'" . $value;
        }

        return $value;
    }
}
