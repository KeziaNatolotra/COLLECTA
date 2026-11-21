<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

return new class extends Migration
{
    private const REFERENCE_COLUMNS = [
        'transactions' => 'reference_externe',
        'recus' => 'numero_recu',
        'taxes' => 'code',
    ];

    private const BACKUP_TABLE = 'operation_reference_backups';

    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create(self::BACKUP_TABLE, function (Blueprint $table): void {
            $table->string('entity', 32);
            $table->unsignedBigInteger('record_id');
            $table->string('old_reference')->nullable();
            $table->primary(['entity', 'record_id']);
        });

        Schema::table('obligations', function (Blueprint $table): void {
            $table->string('reference')->nullable()->unique();
        });

        foreach (self::REFERENCE_COLUMNS as $tableName => $column) {
            $this->backUpAndClearReferences($tableName, $column);
        }

        $this->fillIdReferences('transactions', 'reference_externe', 'CTL-TXN');
        $this->fillIdReferences('recus', 'numero_recu', 'CTL-RCT', 'date_emission');
        $this->fillTaxReferences();
        $this->fillIdReferences('obligations', 'reference', 'CTL-OBL');
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        foreach (self::REFERENCE_COLUMNS as $tableName => $column) {
            $this->restoreReferences($tableName, $column);
        }

        Schema::table('obligations', function (Blueprint $table): void {
            $table->dropUnique('obligations_reference_unique');
            $table->dropColumn('reference');
        });

        Schema::dropIfExists(self::BACKUP_TABLE);
    }

    private function backUpAndClearReferences(string $tableName, string $column): void
    {
        DB::table($tableName)
            ->select(['id', $column])
            ->orderBy('id')
            ->chunkById(500, function ($records) use ($tableName, $column): void {
                foreach ($records as $record) {
                    DB::table(self::BACKUP_TABLE)->insert([
                        'entity' => $tableName,
                        'record_id' => $record->id,
                        'old_reference' => $record->{$column},
                    ]);
                    DB::table($tableName)
                        ->where('id', $record->id)
                        ->update([$column => '__REF_TMP__'.$record->id]);
                }
            });
    }

    private function fillIdReferences(
        string $tableName,
        string $column,
        string $prefix,
        string $dateColumn = 'created_at'
    ): void {
        DB::table($tableName)
            ->select(['id', $dateColumn])
            ->orderBy('id')
            ->chunkById(500, function ($records) use ($tableName, $column, $prefix, $dateColumn): void {
                foreach ($records as $record) {
                    DB::table($tableName)
                        ->where('id', $record->id)
                        ->update([
                            $column => $prefix.'-'.$this->yearFor($record, $dateColumn)
                                .'-'.str_pad((string) $record->id, 5, '0', STR_PAD_LEFT),
                        ]);
                }
            });
    }

    private function fillTaxReferences(): void
    {
        $usedCodes = [];

        DB::table(self::BACKUP_TABLE)
            ->where('entity', 'taxes')
            ->orderBy('record_id')
            ->chunkById(500, function ($backups) use (&$usedCodes): void {
                foreach ($backups as $backup) {
                    $suffix = preg_replace(
                        '/^(?:(?:CTL|CLT|CLT)-)?TAX-/i',
                        '',
                        (string) $backup->old_reference
                    ) ?? (string) $backup->old_reference;
                    $suffix = strtoupper(Str::slug($suffix, '-'));
                    $suffix = substr($suffix, 0, 247);
                    $baseSuffix = $suffix === '' ? (string) $backup->record_id : $suffix;
                    $code = 'CTL-TAX-'.$baseSuffix;
                    $sequence = 2;

                    while (isset($usedCodes[strtolower($code)])) {
                        $suffix = '-'.$sequence++;
                        $code = 'CTL-TAX-'.substr($baseSuffix, 0, 247 - strlen($suffix)).$suffix;
                    }

                    $usedCodes[strtolower($code)] = true;
                    DB::table('taxes')
                        ->where('id', $backup->record_id)
                        ->update(['code' => $code]);
                }
            }, 'record_id');
    }

    private function restoreReferences(string $tableName, string $column): void
    {
        DB::table(self::BACKUP_TABLE)
            ->where('entity', $tableName)
            ->orderBy('record_id')
            ->chunkById(500, function ($backups) use ($tableName, $column): void {
                foreach ($backups as $backup) {
                    DB::table($tableName)
                        ->where('id', $backup->record_id)
                        ->update([$column => '__ROLLBACK__'.$backup->record_id]);
                }
            }, 'record_id');

        DB::table(self::BACKUP_TABLE)
            ->where('entity', $tableName)
            ->orderBy('record_id')
            ->chunkById(500, function ($backups) use ($tableName, $column): void {
                foreach ($backups as $backup) {
                    if ($backup->old_reference !== null) {
                        $conflictingRecordId = DB::table($tableName)
                            ->where($column, $backup->old_reference)
                            ->where('id', '!=', $backup->record_id)
                            ->value('id');

                        if ($conflictingRecordId !== null) {
                            DB::table($tableName)
                                ->where('id', $conflictingRecordId)
                                ->update([$column => '__ROLLBACK__'.$conflictingRecordId]);
                        }
                    }

                    DB::table($tableName)
                        ->where('id', $backup->record_id)
                        ->update([$column => $backup->old_reference]);
                }
            }, 'record_id');
    }

    private function yearFor(object $record, string $dateColumn): string
    {
        return isset($record->{$dateColumn}) && $record->{$dateColumn}
            ? Carbon::parse($record->{$dateColumn})->format('Y')
            : now()->format('Y');
    }
};
