<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        $this->assignReferences([
            'administrateur' => 'CTL-AD',
            'responsable_financière' => 'CTL-RF',
            'responsable_commune' => 'CTL-RC',
            'agent_collecteur' => 'CTL-AG',
        ], 5);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        $this->assignReferences([
            'administrateur' => 'AD-C',
            'responsable_financière' => 'RF-C',
            'responsable_commune' => 'RC-C',
            'agent_collecteur' => 'AG-C',
        ], 2);
    }

    /**
     * Re-number staff references in creation order and keep counters aligned.
     *
     * @param  array<string, string>  $prefixes
     */
    private function assignReferences(array $prefixes, int $padding): void
    {
        foreach ($prefixes as $role => $prefix) {
            $number = 0;
            $userIds = DB::table('users')
                ->where('role', $role)
                ->orderBy('id')
                ->pluck('id');

            foreach ($userIds as $userId) {
                $number++;

                DB::table('users')
                    ->where('id', $userId)
                    ->update([
                        'reference' => $prefix.'-'.str_pad(
                            (string) $number,
                            $padding,
                            '0',
                            STR_PAD_LEFT
                        ),
                    ]);
            }

            DB::table('user_reference_sequences')->updateOrInsert(
                ['role' => $role],
                ['last_number' => $number],
            );
        }
    }
};
