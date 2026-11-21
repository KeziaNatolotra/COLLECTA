<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('paiements', function (Blueprint $table): void {
            $table->decimal('virement_montant', 12, 2)->nullable();
            $table->string('virement_reference', 120)->nullable();
            $table->string('virement_justificatif')->nullable();
            $table->timestamp('virement_effectue_at')->nullable();
            $table->timestamp('virement_deadline_at')->nullable();
            $table->index(
                ['moyen', 'statut', 'virement_effectue_at', 'virement_deadline_at'],
                'paiements_cash_transfer_expiry_index'
            );
        });

        DB::table('paiements')
            ->where('moyen', 'especes')
            ->where('statut', 'pending')
            ->whereNull('virement_deadline_at')
            ->select(['id', 'created_at'])
            ->orderBy('id')
            ->chunkById(100, function ($payments): void {
                foreach ($payments as $payment) {
                    $createdAt = Carbon::parse($payment->created_at, config('app.timezone'))
                        ->setTimezone('Indian/Antananarivo');
                    $deadline = $createdAt->copy()->addDay()->setTime(8, 0);

                    DB::table('paiements')
                        ->where('id', $payment->id)
                        ->update([
                            'virement_deadline_at' => $deadline
                                ->setTimezone(config('app.timezone'))
                                ->format('Y-m-d H:i:s'),
                        ]);
                }
            });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('paiements', function (Blueprint $table): void {
            $table->dropIndex('paiements_cash_transfer_expiry_index');
            $table->dropColumn([
                'virement_montant',
                'virement_reference',
                'virement_justificatif',
                'virement_effectue_at',
                'virement_deadline_at',
            ]);
        });
    }
};
