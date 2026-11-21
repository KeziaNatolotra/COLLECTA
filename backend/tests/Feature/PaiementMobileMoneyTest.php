<?php

use App\Models\Contribuable;
use App\Models\QrCode;
use App\Models\User;
use App\Models\Zone;
use App\Notifications\CashPaymentNotification;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RolePermissionSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

beforeEach(function () {
    $this->seed([
        RoleSeeder::class,
        PermissionSeeder::class,
        RolePermissionSeeder::class,
    ]);
});

function createPayableObligation(
    User $contribuable,
    string $montantDu = '20000.00',
    string $montantPaye = '0.00',
    bool $partiel = false
): int {
    $periodiciteId = DB::table('periodicites')->insertGetId([
        'code' => 'test-period-'.uniqid(),
        'libelle' => 'Mensuelle',
        'frequence' => 'mensuelle',
        'created_at' => now(),
        'updated_at' => now(),
    ]);
    $taxeId = DB::table('taxes')->insertGetId([
        'code' => 'test-tax-'.uniqid(),
        'libelle' => 'Taxe de marché',
        'nature' => 'taxe',
        'type_montant' => 'fixe',
        'partiel' => $partiel,
        'periodicite_id' => $periodiciteId,
        'date_debut' => today(),
        'created_at' => now(),
        'updated_at' => now(),
    ]);

    return DB::table('obligations')->insertGetId([
        'taxe_id' => $taxeId,
        'contribuable_id' => $contribuable->id,
        'periode_debut' => '2026-10-01',
        'periode_fin' => '2026-10-31',
        'date_echeance' => '2026-10-31',
        'montant_du' => $montantDu,
        'montant_paye' => $montantPaye,
        'statut' => $montantPaye === '0.00' ? 'a_payer' : 'partiellement_payee',
        'created_at' => now(),
        'updated_at' => now(),
    ]);
}

function initiateMockPayment(TestCase $testCase, User $initiateur, int $obligationId)
{
    return $testCase->actingAs($initiateur, 'sanctum')
        ->postJson('/api/paiements', [
            'obligation_id' => $obligationId,
            'numero_telephone' => '034 12 345 67',
            'operateur' => 'orange_money',
        ]);
}

test('a successful mock Mobile Money payment settles the obligation and creates a receipt', function () {
    $contribuable = User::factory()->create();
    $obligationId = createPayableObligation($contribuable);

    $initiation = initiateMockPayment($this, $contribuable, $obligationId)
        ->assertCreated()
        ->assertJsonPath('montant', '20000.00')
        ->assertJsonPath('statut', 'pending')
        ->assertJsonPath('transaction.operateur', 'orange_money')
        ->assertJsonPath('transaction.numero_telephone', '0341234567');
    $reference = $initiation->json('transaction.reference_externe');
    expect($reference)->toMatch('/^CTL-TXN-\d{4}-\d{5}$/');
    expect($initiation->json('reference'))->toBe(
        'CLT-PAY-'.str_pad((string) $initiation->json('id'), 6, '0', STR_PAD_LEFT)
    );

    $callback = $this->actingAs($contribuable, 'sanctum')
        ->postJson("/api/mock-mobile-money/{$reference}/simulate", ['pin' => '1234'])
        ->assertOk()
        ->assertJsonPath('status', 'success')
        ->assertJsonPath('recu.statut', 'valide');
    expect($callback->json('recu.numero_recu'))->toMatch('/^CTL-RCT-\d{4}-\d{5}$/');

    $this->assertDatabaseHas('obligations', [
        'id' => $obligationId,
        'montant_paye' => '20000.00',
        'statut' => 'payee',
    ]);
    $this->assertDatabaseHas('paiements', ['obligation_id' => $obligationId, 'statut' => 'succes']);
    $this->assertDatabaseHas('recus', ['paiement_id' => $initiation->json('id'), 'statut' => 'valide']);
});

test('a payment receipt includes only the active QR code of its taxpayer', function () {
    $contribuable = User::factory()->create(['role' => 'contribuables']);
    $profil = Contribuable::create([
        'user_id' => $contribuable->id,
        'reference' => 'QR-'.uniqid(),
    ]);
    QrCode::create([
        'contribuable_id' => $profil->id,
        'code' => 'CLT-QR-ACTIVE',
        'is_active' => true,
        'genere_at' => now(),
    ]);
    QrCode::create([
        'contribuable_id' => $profil->id,
        'code' => 'CLT-QR-INACTIVE',
        'is_active' => false,
        'genere_at' => now(),
    ]);
    $obligationId = createPayableObligation($contribuable);
    $initiation = initiateMockPayment($this, $contribuable, $obligationId)->assertCreated();
    $reference = $initiation->json('transaction.reference_externe');

    $this->actingAs($contribuable, 'sanctum')
        ->postJson("/api/mock-mobile-money/{$reference}/simulate", ['pin' => '1234'])
        ->assertOk();

    $this->actingAs($contribuable, 'sanctum')
        ->getJson('/api/paiements/'.$initiation->json('id'))
        ->assertOk()
        ->assertJsonCount(1, 'obligation.contribuable.contribuable.qr_codes')
        ->assertJsonPath(
            'obligation.contribuable.contribuable.qr_codes.0.code',
            'CLT-QR-ACTIVE'
        );
});

test('opening a paid receipt creates one active QR code when the taxpayer has none', function () {
    $contribuable = User::factory()->create(['role' => 'contribuables']);
    $profil = Contribuable::create([
        'user_id' => $contribuable->id,
        'reference' => 'QR-'.uniqid(),
    ]);
    $obligationId = createPayableObligation($contribuable);
    $initiation = initiateMockPayment($this, $contribuable, $obligationId)->assertCreated();
    $reference = $initiation->json('transaction.reference_externe');

    $this->actingAs($contribuable, 'sanctum')
        ->postJson("/api/mock-mobile-money/{$reference}/simulate", ['pin' => '1234'])
        ->assertOk();

    $url = '/api/paiements/'.$initiation->json('id');
    $recu = $this->actingAs($contribuable, 'sanctum')->getJson($url)->assertOk();
    $code = $recu->json('obligation.contribuable.contribuable.qr_codes.0.code');

    expect($code)->toMatch('/^CLT-QR-[A-Z0-9]{12}$/');
    $recu->assertJsonPath(
        'obligation.contribuable.contribuable.qr_codes.0.is_active',
        true
    );
    $this->assertDatabaseHas('qr_codes', [
        'contribuable_id' => $profil->id,
        'code' => $code,
        'is_active' => true,
    ]);

    $this->actingAs($contribuable, 'sanctum')
        ->getJson($url)
        ->assertOk()
        ->assertJsonPath('obligation.contribuable.contribuable.qr_codes.0.code', $code);
    $this->assertDatabaseCount('qr_codes', 1);
});

test('a failed mock payment leaves the obligation unpaid and does not create a receipt', function () {
    $contribuable = User::factory()->create();
    $obligationId = createPayableObligation($contribuable);
    $initiation = initiateMockPayment($this, $contribuable, $obligationId)->assertCreated();
    $reference = $initiation->json('transaction.reference_externe');

    $this->actingAs($contribuable, 'sanctum')
        ->postJson("/api/mock-mobile-money/{$reference}/simulate", ['pin' => '0000'])
        ->assertOk()
        ->assertJsonPath('status', 'failed')
        ->assertJsonPath('recu', null);

    $this->assertDatabaseHas('obligations', [
        'id' => $obligationId,
        'montant_paye' => '0.00',
        'statut' => 'a_payer',
    ]);
    $this->assertDatabaseHas('paiements', ['id' => $initiation->json('id'), 'statut' => 'echec']);
    $this->assertDatabaseMissing('recus', ['paiement_id' => $initiation->json('id')]);
});

test('a successful partial payment records the correct obligation status', function () {
    $contribuable = User::factory()->create();
    $obligationId = createPayableObligation($contribuable, partiel: true);

    $initiation = $this->actingAs($contribuable, 'sanctum')
        ->postJson('/api/paiements', [
            'obligation_id' => $obligationId,
            'montant' => 10000,
            'numero_telephone' => '0341234567',
            'operateur' => 'orange_money',
        ])
        ->assertCreated();

    $reference = $initiation->json('transaction.reference_externe');
    $this->actingAs($contribuable, 'sanctum')
        ->postJson("/api/mock-mobile-money/{$reference}/simulate", ['pin' => '1234'])
        ->assertOk();

    $this->assertDatabaseHas('obligations', [
        'id' => $obligationId,
        'montant_paye' => '10000.00',
        'statut' => 'partiellement_payee',
    ]);
});

test('a tax that forbids partial payments rejects a payment below the remaining balance', function () {
    $contribuable = User::factory()->create();
    $obligationId = createPayableObligation($contribuable);

    $this->actingAs($contribuable, 'sanctum')
        ->postJson('/api/paiements', [
            'obligation_id' => $obligationId,
            'montant' => 10000,
            'numero_telephone' => '0341234567',
            'operateur' => 'orange_money',
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('montant')
        ->assertJsonPath(
            'errors.montant.0',
            'Le paiement doit couvrir la totalité du solde : les paiements fractionnés ne sont pas autorisés pour cette taxe.'
        );

    $this->assertDatabaseMissing('paiements', ['obligation_id' => $obligationId]);
});

test('a pending payment cannot make a non-partial tax payable in smaller installments', function () {
    $contribuable = User::factory()->create();
    $obligationId = createPayableObligation($contribuable);
    DB::table('paiements')->insert([
        'obligation_id' => $obligationId,
        'initiateur_id' => $contribuable->id,
        'montant' => 10000,
        'moyen' => 'mobile_money',
        'statut' => 'pending',
        'created_at' => now(),
        'updated_at' => now(),
    ]);

    $this->actingAs($contribuable, 'sanctum')
        ->postJson('/api/paiements', [
            'obligation_id' => $obligationId,
            'montant' => 10000,
            'numero_telephone' => '0341234567',
            'operateur' => 'orange_money',
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('montant');

    $this->assertDatabaseCount('paiements', 1);
});

test('a pending payment is completed by the PIN callback', function () {
    $contribuable = User::factory()->create();
    $obligationId = createPayableObligation($contribuable);
    $initiation = initiateMockPayment($this, $contribuable, $obligationId)->assertCreated();
    $reference = $initiation->json('transaction.reference_externe');

    expect($initiation->json('transaction.statut'))->toBe('pending');

    $this->actingAs($contribuable, 'sanctum')
        ->postJson("/api/mock-mobile-money/{$reference}/simulate", ['pin' => '1234'])
        ->assertOk()
        ->assertJsonPath('status', 'success')
        ->assertJsonPath('recu.statut', 'valide');
});

test('a pending payment reserves the remaining balance against another initiation', function () {
    $contribuable = User::factory()->create();
    $obligationId = createPayableObligation($contribuable);
    initiateMockPayment($this, $contribuable, $obligationId)->assertCreated();

    initiateMockPayment($this, $contribuable, $obligationId)
        ->assertUnprocessable()
        ->assertJsonValidationErrors('obligation_id');
});

test('a callback is idempotent and only settles the obligation once', function () {
    $contribuable = User::factory()->create();
    $obligationId = createPayableObligation($contribuable);
    $initiation = initiateMockPayment($this, $contribuable, $obligationId)->assertCreated();
    $reference = $initiation->json('transaction.reference_externe');

    $this->actingAs($contribuable, 'sanctum')
        ->postJson("/api/mock-mobile-money/{$reference}/simulate", ['pin' => '4321'])
        ->assertOk()
        ->assertJsonPath('status', 'success');

    $this->actingAs($contribuable, 'sanctum')
        ->postJson("/api/mock-mobile-money/{$reference}/simulate", ['pin' => '4321'])
        ->assertConflict();

    $this->assertDatabaseHas('obligations', [
        'id' => $obligationId,
        'montant_paye' => '20000.00',
    ]);
    $this->assertDatabaseCount('recus', 1);
});

test('the callback requires a four digit PIN and keeps an invalid attempt pending', function () {
    $contribuable = User::factory()->create();
    $obligationId = createPayableObligation($contribuable);
    $initiation = initiateMockPayment($this, $contribuable, $obligationId)->assertCreated();
    $reference = $initiation->json('transaction.reference_externe');

    $this->actingAs($contribuable, 'sanctum')
        ->postJson("/api/mock-mobile-money/{$reference}/simulate", ['pin' => '12'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('pin');

    $this->assertDatabaseHas('transactions', [
        'reference_externe' => $reference,
        'statut' => 'pending',
        'callback_recu_at' => null,
    ]);
});

test('a pending transaction can be cancelled and cannot later settle', function () {
    $contribuable = User::factory()->create();
    $obligationId = createPayableObligation($contribuable);
    $initiation = initiateMockPayment($this, $contribuable, $obligationId)->assertCreated();
    $reference = $initiation->json('transaction.reference_externe');

    $this->actingAs($contribuable, 'sanctum')
        ->postJson("/api/mock-mobile-money/{$reference}/cancel")
        ->assertOk()
        ->assertJsonPath('status', 'cancelled')
        ->assertJsonPath('paiement.statut', 'annule');

    $this->actingAs($contribuable, 'sanctum')
        ->postJson("/api/mock-mobile-money/{$reference}/simulate", ['pin' => '1234'])
        ->assertConflict();

    $this->assertDatabaseHas('transactions', [
        'reference_externe' => $reference,
        'statut' => 'annule',
    ]);
    $this->assertDatabaseHas('obligations', [
        'id' => $obligationId,
        'montant_paye' => '0.00',
    ]);
    $this->assertDatabaseMissing('recus', ['paiement_id' => $initiation->json('id')]);
});

test('the transactions list exposes attempts with their operator phone amount and status', function () {
    $contribuable = User::factory()->create();
    $obligationId = createPayableObligation($contribuable);
    $initiation = initiateMockPayment($this, $contribuable, $obligationId)->assertCreated();
    $reference = $initiation->json('transaction.reference_externe');

    $this->actingAs($contribuable, 'sanctum')
        ->getJson('/api/transactions')
        ->assertOk()
        ->assertJsonCount(1)
        ->assertJsonFragment([
            'reference_externe' => $reference,
            'operateur' => 'orange_money',
            'numero_telephone' => '0341234567',
            'statut' => 'pending',
        ])
        ->assertJsonFragment(['montant' => '20000.00'])
        ->assertJsonStructure([[
            'created_at',
            'reference_externe',
            'paiement' => ['montant'],
        ]]);
});

test('the transactions list includes successful failed and cancelled attempts', function () {
    $attempts = [];

    foreach (['success', 'failed', 'cancelled'] as $result) {
        $contribuable = User::factory()->create();
        $obligationId = createPayableObligation($contribuable);
        $payment = initiateMockPayment($this, $contribuable, $obligationId)->assertCreated();
        $reference = $payment->json('transaction.reference_externe');
        $attempts[] = [$contribuable, $reference, $result];
    }

    foreach ($attempts as [$contribuable, $reference, $result]) {
        $request = $this->actingAs($contribuable, 'sanctum');

        if ($result === 'cancelled') {
            $request->postJson("/api/mock-mobile-money/{$reference}/cancel")->assertOk();
        } else {
            $request->postJson("/api/mock-mobile-money/{$reference}/simulate", [
                'pin' => $result === 'success' ? '1234' : '0000',
            ])->assertOk();
        }
    }

    $municipalManager = User::factory()->create(['role' => 'responsable_commune']);
    $response = $this->actingAs($municipalManager, 'sanctum')
        ->getJson('/api/transactions')
        ->assertOk()
        ->assertJsonCount(3);

    expect(collect($response->json())->pluck('statut')->all())
        ->toContain('succes', 'echec', 'annule');
});

test('a contributor cannot initiate a payment against another contributor obligation', function () {
    $contribuable = User::factory()->create();
    $autreContribuable = User::factory()->create();
    $obligationId = createPayableObligation($autreContribuable);

    $this->actingAs($contribuable, 'sanctum')
        ->postJson('/api/paiements', [
            'obligation_id' => $obligationId,
            'numero_telephone' => '0341234567',
            'operateur' => 'orange_money',
        ])
        ->assertNotFound();

    $this->assertDatabaseMissing('paiements', ['obligation_id' => $obligationId]);
});

test('payment initiation requires a Malagasy Mobile Money number and permission', function () {
    $contribuable = User::factory()->create();
    $obligationId = createPayableObligation($contribuable);

    $this->actingAs($contribuable, 'sanctum')
        ->postJson('/api/paiements', [
            'obligation_id' => $obligationId,
            'numero_telephone' => '012345',
            'operateur' => 'orange_money',
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('numero_telephone');

    $municipalManager = User::factory()->create(['role' => 'responsable_commune']);
    $this->actingAs($municipalManager, 'sanctum')
        ->postJson('/api/paiements', [
            'obligation_id' => $obligationId,
            'numero_telephone' => '0341234567',
            'operateur' => 'orange_money',
        ])
        ->assertForbidden();
});

test('payment initiation requires authentication', function () {
    $this->postJson('/api/paiements', [])
        ->assertUnauthorized();
});

test('finance can verify a pending payment without changing its status after a minute', function () {
    $contribuable = User::factory()->create();
    $obligationId = createPayableObligation($contribuable);
    $initiation = initiateMockPayment($this, $contribuable, $obligationId)->assertCreated();
    $financeManager = User::factory()->create(['role' => 'responsable_financière']);

    $this->travel(61)->seconds();

    $this->actingAs($financeManager, 'sanctum')
        ->getJson('/api/paiements')
        ->assertOk()
        ->assertJsonCount(1);

    $this->actingAs($financeManager, 'sanctum')
        ->getJson('/api/paiements/'.$initiation->json('id').'/verify')
        ->assertOk()
        ->assertJsonPath('statut', 'pending')
        ->assertJsonPath('transaction.statut', 'pending');

    $this->actingAs($financeManager, 'sanctum')
        ->getJson('/api/reports/payments')
        ->assertOk()
        ->assertJsonPath('data.0.statut', 'pending')
        ->assertJsonPath('data.0.reference_transaction', $initiation->json('transaction.reference_externe'));

    $this->assertDatabaseHas('paiements', [
        'id' => $initiation->json('id'),
        'statut' => 'pending',
    ]);
    $this->assertDatabaseMissing('recus', ['paiement_id' => $initiation->json('id')]);
});

test('municipal manager can view transactions but cannot verify them', function () {
    $contribuable = User::factory()->create();
    $obligationId = createPayableObligation($contribuable);
    $initiation = initiateMockPayment($this, $contribuable, $obligationId)->assertCreated();
    $municipalManager = User::factory()->create(['role' => 'responsable_commune']);

    $this->actingAs($municipalManager, 'sanctum')
        ->getJson('/api/paiements')
        ->assertOk()
        ->assertJsonCount(1);

    $this->actingAs($municipalManager, 'sanctum')
        ->getJson('/api/paiements/'.$initiation->json('id').'/verify')
        ->assertForbidden();
});

test('only finance can decide cash payments and mobile money cannot use either decision', function () {
    $contribuable = User::factory()->create();
    $obligationId = createPayableObligation($contribuable);
    $payment = initiateMockPayment($this, $contribuable, $obligationId)->assertCreated();
    $financeManager = User::factory()->create(['role' => 'responsable_financière']);
    $municipalManager = User::factory()->create(['role' => 'responsable_commune']);

    $this->actingAs($financeManager, 'sanctum')
        ->postJson('/api/paiements/'.$payment->json('id').'/approve-cash')
        ->assertUnprocessable()
        ->assertJsonValidationErrors('paiement');

    $this->actingAs($financeManager, 'sanctum')
        ->postJson('/api/paiements/'.$payment->json('id').'/reject-cash', [
            'motif_refus' => 'Paiement Mobile Money',
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('paiement');

    $this->actingAs($municipalManager, 'sanctum')
        ->postJson('/api/paiements/'.$payment->json('id').'/approve-cash')
        ->assertForbidden();

    $this->actingAs($municipalManager, 'sanctum')
        ->postJson('/api/paiements/'.$payment->json('id').'/reject-cash', [
            'motif_refus' => 'Interdit',
        ])
        ->assertForbidden();

    $this->assertDatabaseHas('paiements', [
        'id' => $payment->json('id'),
        'statut' => 'pending',
    ]);
});

test('collectors cannot initiate Mobile Money payments or inspect another users payments', function () {
    $contribuable = User::factory()->create();
    $obligationId = createPayableObligation($contribuable);
    $initiation = initiateMockPayment($this, $contribuable, $obligationId)->assertCreated();
    $collector = User::factory()->create(['role' => 'agent_collecteur']);

    $this->actingAs($collector, 'sanctum')
        ->postJson('/api/paiements', [
            'obligation_id' => $obligationId,
            'numero_telephone' => '0341234567',
            'operateur' => 'orange_money',
        ])
        ->assertForbidden();

    $this->actingAs($collector, 'sanctum')
        ->getJson('/api/paiements')
        ->assertOk()
        ->assertExactJson([]);

    $this->actingAs($collector, 'sanctum')
        ->getJson('/api/paiements/'.$initiation->json('id'))
        ->assertNotFound();
});

test('a collector can register a partial cash payment and see the remaining balance', function () {
    $this->travelTo(Carbon::parse('2026-11-17 19:00:00', 'Indian/Antananarivo'));

    $collector = User::factory()->create(['role' => 'agent_collecteur']);
    $financeManager = User::factory()->create(['role' => 'responsable_financière']);
    $zone = Zone::create(['nom' => 'Zone de collecte']);
    $collector->agent->zonesAssignees()->attach($zone->id);

    $contribuable = User::factory()->create(['role' => 'contribuables']);
    Contribuable::create([
        'user_id' => $contribuable->id,
        'reference' => 'CASH-'.uniqid(),
        'zone_id' => $zone->id,
    ]);
    $obligationId = createPayableObligation($contribuable, '40000.00', partiel: true);

    $this->actingAs($collector, 'sanctum')
        ->getJson('/api/collectes/obligations?page=1')
        ->assertOk()
        ->assertJsonPath('data.0.id', $obligationId)
        ->assertJsonPath('data.0.montant_du', '40000.00');

    $payment = $this->actingAs($collector, 'sanctum')
        ->postJson('/api/collectes/paiements', [
            'obligation_id' => $obligationId,
            'montant' => 30000,
        ])
        ->assertCreated()
        ->assertJsonPath('moyen', 'especes')
        ->assertJsonPath('statut', 'pending')
        ->assertJsonPath('montant', '30000.00')
        ->assertJsonPath('recu', null);

    $paymentId = $payment->json('id');
    $deadline = Carbon::parse($payment->json('virement_deadline_at'))
        ->setTimezone('Indian/Antananarivo');
    expect($deadline->format('Y-m-d H:i'))->toBe('2026-11-18 20:00');

    $this->assertDatabaseHas('obligations', [
        'id' => $obligationId,
        'montant_paye' => '0.00',
        'statut' => 'a_payer',
    ]);
    $this->assertDatabaseHas('paiements', [
        'id' => $paymentId,
        'obligation_id' => $obligationId,
        'initiateur_id' => $collector->id,
        'montant' => '30000.00',
        'moyen' => 'especes',
        'statut' => 'pending',
    ]);
    $this->assertDatabaseMissing('recus', ['paiement_id' => $paymentId]);

    $this->actingAs($collector, 'sanctum')
        ->postJson('/api/collectes/paiements', [
            'obligation_id' => $obligationId,
            'montant' => 20000,
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('montant');

    $collectionNotification = DB::table('notifications')
        ->where('notifiable_id', $financeManager->id)
        ->where('type', CashPaymentNotification::class)
        ->first();
    expect($collectionNotification)->not->toBeNull();
    expect(json_decode($collectionNotification->data, true)['type'])
        ->toBe(CashPaymentNotification::COLLECTION_RECORDED);

    $this->actingAs($financeManager, 'sanctum')
        ->postJson("/api/paiements/{$paymentId}/approve-cash")
        ->assertUnprocessable()
        ->assertJsonValidationErrors('paiement');

    Storage::fake('local');
    $this->travelTo($deadline->copy()->startOfDay());
    $this->actingAs($collector, 'sanctum')
        ->withHeader('Accept', 'application/json')
        ->post("/api/collectes/paiements/{$paymentId}/virement", [
            'virement_montant' => 29999.99,
            'virement_reference' => 'BANK-REF-01',
            'preuve_virement' => UploadedFile::fake()->create('virement.pdf', 100, 'application/pdf'),
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('virement_montant');

    $this->travelTo($deadline);
    $this->actingAs($collector, 'sanctum')
        ->withHeader('Accept', 'application/json')
        ->post("/api/collectes/paiements/{$paymentId}/virement", [
            'virement_montant' => 30000,
            'virement_reference' => 'BANK-REF-01',
            'preuve_virement' => UploadedFile::fake()->create('virement.pdf', 100, 'application/pdf'),
        ])
        ->assertUnprocessable()
        ->assertJsonPath(
            'errors.virement_reference.0',
            'La déclaration du virement doit être faite avant 20 h.'
        );

    $this->travelTo($deadline->copy()->subSecond());

    $transfer = $this->actingAs($collector, 'sanctum')
        ->withHeader('Accept', 'application/json')
        ->post("/api/collectes/paiements/{$paymentId}/virement", [
            'virement_montant' => 30000,
            'virement_reference' => 'BANK-REF-01',
            'preuve_virement' => UploadedFile::fake()->create('virement.pdf', 100, 'application/pdf'),
        ])
        ->assertOk()
        ->assertJsonPath('statut', 'pending')
        ->assertJsonPath('virement_reference', 'BANK-REF-01');

    $transferProofPath = DB::table('paiements')->where('id', $paymentId)->value('virement_justificatif');
    Storage::disk('local')->assertExists($transferProofPath);

    $requestNotification = DB::table('notifications')
        ->where('notifiable_id', $financeManager->id)
        ->where('type', CashPaymentNotification::class)
        ->latest('created_at')
        ->first();
    expect($requestNotification)->not->toBeNull();
    expect(json_decode($requestNotification->data, true)['type'])
        ->toBe(CashPaymentNotification::VALIDATION_REQUESTED);

    $this->actingAs($financeManager, 'sanctum')
        ->postJson("/api/paiements/{$paymentId}/approve-cash")
        ->assertOk()
        ->assertJsonPath('statut', 'succes')
        ->assertJsonPath('recu.montant', '30000.00');

    $this->actingAs($financeManager, 'sanctum')
        ->postJson("/api/paiements/{$paymentId}/approve-cash")
        ->assertOk()
        ->assertJsonPath('statut', 'succes');

    $this->assertDatabaseHas('obligations', [
        'id' => $obligationId,
        'montant_paye' => '30000.00',
        'statut' => 'partiellement_payee',
    ]);
    $this->assertDatabaseHas('recus', [
        'paiement_id' => $paymentId,
        'montant' => '30000.00',
        'statut' => 'valide',
    ]);
    $this->assertSame(
        1,
        DB::table('recus')->where('paiement_id', $paymentId)->count(),
    );

    $collectorNotification = DB::table('notifications')
        ->where('notifiable_id', $collector->id)
        ->where('type', CashPaymentNotification::class)
        ->first();
    expect($collectorNotification)->not->toBeNull();
    expect(json_decode($collectorNotification->data, true)['type'])
        ->toBe(CashPaymentNotification::VALIDATED);

    $taxpayerNotification = DB::table('notifications')
        ->where('notifiable_id', $contribuable->id)
        ->where('type', CashPaymentNotification::class)
        ->first();
    expect($taxpayerNotification)->not->toBeNull();
    $taxpayerNotificationData = json_decode($taxpayerNotification->data, true);
    expect($taxpayerNotificationData['type'])->toBe(CashPaymentNotification::VALIDATED);
    expect($taxpayerNotificationData['message'])->toBe('Votre paiement en espèces a été validé.');

    $this->actingAs($collector, 'sanctum')
        ->getJson('/api/dashboard/overview')
        ->assertOk()
        ->assertJsonPath('recent_payments.0.moyen', 'especes')
        ->assertJsonPath('recent_payments.0.remaining_amount', 10000);
});

test('finance can reject a cash payment only with a reason and both recipients are notified', function () {
    $collector = User::factory()->create(['role' => 'agent_collecteur']);
    $financeManager = User::factory()->create(['role' => 'responsable_financière']);
    $zone = Zone::create(['nom' => 'Zone de refus']);
    $collector->agent->zonesAssignees()->attach($zone->id);

    $contribuable = User::factory()->create(['role' => 'contribuables']);
    Contribuable::create([
        'user_id' => $contribuable->id,
        'reference' => 'CASH-'.uniqid(),
        'zone_id' => $zone->id,
    ]);
    $obligationId = createPayableObligation($contribuable, '40000.00', partiel: true);
    $payment = $this->actingAs($collector, 'sanctum')
        ->postJson('/api/collectes/paiements', [
            'obligation_id' => $obligationId,
            'montant' => 30000,
        ])
        ->assertCreated()
        ->assertJsonPath('statut', 'pending');
    $paymentId = $payment->json('id');

    $this->actingAs($financeManager, 'sanctum')
        ->postJson("/api/paiements/{$paymentId}/reject-cash", ['motif_refus' => ''])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('motif_refus');

    $this->assertDatabaseHas('paiements', [
        'id' => $paymentId,
        'statut' => 'pending',
        'motif_refus' => null,
    ]);

    $reason = 'Le montant déclaré ne correspond pas au reçu terrain.';
    $this->actingAs($financeManager, 'sanctum')
        ->postJson("/api/paiements/{$paymentId}/reject-cash", ['motif_refus' => $reason])
        ->assertOk()
        ->assertJsonPath('statut', 'echec')
        ->assertJsonPath('motif_refus', $reason);

    $this->assertDatabaseHas('paiements', [
        'id' => $paymentId,
        'statut' => 'echec',
        'motif_refus' => $reason,
    ]);
    $this->assertDatabaseHas('obligations', [
        'id' => $obligationId,
        'montant_paye' => '0.00',
        'statut' => 'a_payer',
    ]);
    $this->assertDatabaseMissing('recus', ['paiement_id' => $paymentId]);

    foreach ([$collector, $contribuable] as $recipient) {
        $notification = DB::table('notifications')
            ->where('notifiable_id', $recipient->id)
            ->where('type', CashPaymentNotification::class)
            ->latest('created_at')
            ->first();
        expect($notification)->not->toBeNull();
        $notificationData = json_decode($notification->data, true);
        expect($notificationData['type'])->toBe(CashPaymentNotification::REJECTED);
        expect($notificationData['motif_refus'])->toBe($reason);
        expect($notificationData['message'])->toBe($recipient->id === $collector->id
            ? "Votre encaissement de 30 000 Ar a été refusé par la responsable financière. Motif : {$reason}"
            : 'Votre paiement en espèces a été refusé. Motif : '.rtrim($reason, '.')
                .'. Agent collecteur : '.trim($collector->prenom.' '.$collector->nom).'.');
    }
});

test('cash payment without a transfer is automatically rejected at its Madagascar deadline', function () {
    $collector = User::factory()->create(['role' => 'agent_collecteur']);
    $zone = Zone::create(['nom' => 'Zone de virement expiré']);
    $collector->agent->zonesAssignees()->attach($zone->id);

    $contribuable = User::factory()->create(['role' => 'contribuables']);
    Contribuable::create([
        'user_id' => $contribuable->id,
        'reference' => 'CASH-'.uniqid(),
        'zone_id' => $zone->id,
    ]);
    $obligationId = createPayableObligation($contribuable, '40000.00', partiel: true);
    $payment = $this->actingAs($collector, 'sanctum')
        ->postJson('/api/collectes/paiements', [
            'obligation_id' => $obligationId,
            'montant' => 30000,
        ])
        ->assertCreated()
        ->assertJsonPath('statut', 'pending');
    $paymentId = $payment->json('id');
    $deadline = Carbon::parse($payment->json('virement_deadline_at'));

    $this->travelTo($deadline);
    $this->artisan('cash:reject-untransferred')->assertSuccessful();

    $this->assertDatabaseHas('paiements', [
        'id' => $paymentId,
        'statut' => 'echec',
        'motif_refus' => CashPaymentNotification::MISSED_TRANSFER_REASON,
    ]);
    $this->assertDatabaseHas('obligations', [
        'id' => $obligationId,
        'montant_paye' => '0.00',
        'statut' => 'a_payer',
    ]);

    foreach ([$collector, $contribuable] as $recipient) {
        $notification = DB::table('notifications')
            ->where('notifiable_id', $recipient->id)
            ->where('type', CashPaymentNotification::class)
            ->latest('created_at')
            ->first();
        expect($notification)->not->toBeNull();
        $data = json_decode($notification->data, true);
        expect($data['type'])->toBe(CashPaymentNotification::REJECTED);
        expect($data['motif_refus'])->toBe(CashPaymentNotification::MISSED_TRANSFER_REASON);
    }

    $taxpayerNotification = DB::table('notifications')
        ->where('notifiable_id', $contribuable->id)
        ->where('type', CashPaymentNotification::class)
        ->latest('created_at')
        ->first();
    expect(json_decode($taxpayerNotification->data, true)['message'])
        ->toContain('Agent collecteur :');
});

test('cash collection refuses an amount above the balance and obligations outside assigned zones', function () {
    $collector = User::factory()->create(['role' => 'agent_collecteur']);
    $assignedZone = Zone::create(['nom' => 'Zone autorisée']);
    $collector->agent->zonesAssignees()->attach($assignedZone->id);
    $outsideZone = Zone::create(['nom' => 'Zone non autorisée']);

    $assignedTaxpayer = User::factory()->create(['role' => 'contribuables']);
    Contribuable::create([
        'user_id' => $assignedTaxpayer->id,
        'reference' => 'CASH-'.uniqid(),
        'zone_id' => $assignedZone->id,
    ]);
    $assignedObligationId = createPayableObligation($assignedTaxpayer, '20000.00');

    $outsideTaxpayer = User::factory()->create(['role' => 'contribuables']);
    Contribuable::create([
        'user_id' => $outsideTaxpayer->id,
        'reference' => 'CASH-'.uniqid(),
        'zone_id' => $outsideZone->id,
    ]);
    $outsideObligationId = createPayableObligation($outsideTaxpayer, '20000.00');

    $this->actingAs($collector, 'sanctum')
        ->getJson('/api/collectes/obligations?page=1')
        ->assertOk()
        ->assertJsonCount(1, 'data')
        ->assertJsonPath('data.0.id', $assignedObligationId);

    $this->actingAs($collector, 'sanctum')
        ->postJson('/api/collectes/paiements', [
            'obligation_id' => $assignedObligationId,
            'montant' => 20001,
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('montant');

    $this->actingAs($collector, 'sanctum')
        ->postJson('/api/collectes/paiements', [
            'obligation_id' => $outsideObligationId,
            'montant' => 10000,
        ])
        ->assertNotFound();

    $this->assertDatabaseMissing('paiements', ['obligation_id' => $assignedObligationId]);
    $this->assertDatabaseMissing('paiements', ['obligation_id' => $outsideObligationId]);
});
