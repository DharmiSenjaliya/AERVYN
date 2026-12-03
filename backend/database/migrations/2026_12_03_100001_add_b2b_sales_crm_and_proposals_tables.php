<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('buyer_inquiries')) {
            Schema::table('buyer_inquiries', function (Blueprint $table) {
                if (!Schema::hasColumn('buyer_inquiries', 'buyer_type')) {
                    $table->string('buyer_type', 48)->nullable()->after('company');
                    $table->index('buyer_type', 'bi_buyer_type_idx');
                }
                if (!Schema::hasColumn('buyer_inquiries', 'expected_timeline')) {
                    $table->string('expected_timeline', 64)->nullable()->after('budget_range');
                }
                if (!Schema::hasColumn('buyer_inquiries', 'decision_maker_status')) {
                    $table->string('decision_maker_status', 48)->nullable()->after('expected_timeline');
                }
                if (!Schema::hasColumn('buyer_inquiries', 'hosting_preference')) {
                    $table->string('hosting_preference', 48)->nullable()->after('decision_maker_status');
                }
                if (!Schema::hasColumn('buyer_inquiries', 'customization_scope')) {
                    $table->json('customization_scope')->nullable()->after('project_requirements');
                }
                if (!Schema::hasColumn('buyer_inquiries', 'qualification_score')) {
                    $table->unsignedTinyInteger('qualification_score')->default(0)->after('priority');
                }
                if (!Schema::hasColumn('buyer_inquiries', 'qualification_breakdown')) {
                    $table->json('qualification_breakdown')->nullable()->after('qualification_score');
                }
                if (!Schema::hasColumn('buyer_inquiries', 'demo_scheduled_at')) {
                    $table->date('demo_scheduled_at')->nullable()->after('follow_up_date');
                }
                if (!Schema::hasColumn('buyer_inquiries', 'proposal_sent_at')) {
                    $table->date('proposal_sent_at')->nullable()->after('demo_scheduled_at');
                }
                if (!Schema::hasColumn('buyer_inquiries', 'decision_date')) {
                    $table->date('decision_date')->nullable()->after('proposal_sent_at');
                }
            });
        }

        if (!Schema::hasTable('buyer_proposals')) {
            Schema::create('buyer_proposals', function (Blueprint $table) {
                $table->id();
                $table->string('proposal_code', 64)->unique();
                $table->foreignId('inquiry_id')->nullable()->constrained('buyer_inquiries')->nullOnDelete();
                $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
                $table->string('buyer_company', 160);
                $table->string('buyer_contact_name', 120);
                $table->string('buyer_email', 160);
                $table->string('buyer_type', 48)->nullable();
                $table->string('package_tier', 48)->default('core_source')->index();
                $table->string('license_model', 48)->default('non_exclusive');
                $table->string('status', 32)->default('draft')->index();
                $table->json('scope_breakdown')->nullable();
                $table->json('estimate_items')->nullable();
                $table->string('currency', 8)->default('USD');
                $table->decimal('total_amount', 12, 2)->default(0);
                $table->string('deployment_target', 120)->nullable();
                $table->string('support_plan', 120)->nullable();
                $table->string('estimated_timeline', 80)->nullable();
                $table->date('valid_until')->nullable();
                $table->text('commercial_notes')->nullable();
                $table->timestamp('sent_at')->nullable();
                $table->timestamps();
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('buyer_proposals');

        if (Schema::hasTable('buyer_inquiries')) {
            Schema::table('buyer_inquiries', function (Blueprint $table) {
                foreach ([
                    'buyer_type',
                    'expected_timeline',
                    'decision_maker_status',
                    'hosting_preference',
                    'customization_scope',
                    'qualification_score',
                    'qualification_breakdown',
                    'demo_scheduled_at',
                    'proposal_sent_at',
                    'decision_date',
                ] as $col) {
                    if (Schema::hasColumn('buyer_inquiries', $col)) {
                        $table->dropColumn($col);
                    }
                }
            });
        }
    }
};
