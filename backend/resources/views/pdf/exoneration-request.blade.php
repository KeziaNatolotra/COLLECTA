<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="utf-8">
    <style>
        body { color: #1f2937; font-family: DejaVu Sans, sans-serif; font-size: 12px; line-height: 1.6; }
        h1 { color: #14532d; font-size: 22px; margin-bottom: 4px; }
        h2 { font-size: 14px; margin: 24px 0 8px; }
        .muted { color: #6b7280; }
        table { border-collapse: collapse; width: 100%; }
        td { border-bottom: 1px solid #e5e7eb; padding: 8px 4px; vertical-align: top; }
        td:first-child { color: #4b5563; width: 34%; }
        .reason { border: 1px solid #d1d5db; padding: 12px; white-space: pre-wrap; }
        .notice { background: #f3f4f6; margin-top: 24px; padding: 12px; }
    </style>
</head>
<body>
    <h1>Demande d’exonération</h1>
    <p class="muted">Document généré le {{ now()->format('d/m/Y à H:i') }}</p>

    <table>
        <tr>
            <td>Référence de la demande</td>
            <td>#{{ $exoneration->id }}</td>
        </tr>
        <tr>
            <td>Contribuable</td>
            <td>
                {{ $taxpayer->nom }} {{ $taxpayer->prenom }}
                @if ($taxpayer->contribuable?->raison_sociale)
                    — {{ $taxpayer->contribuable->raison_sociale }}
                @endif
            </td>
        </tr>
        <tr>
            <td>Obligation concernée</td>
            <td>{{ $obligation->taxe?->libelle ?? 'Obligation #'.$obligation->id }}</td>
        </tr>
        <tr>
            <td>Montant demandé</td>
            <td>{{ number_format($amount, 2, ',', ' ') }} Ar</td>
        </tr>
        <tr>
            <td>Date de la demande</td>
            <td>{{ $exoneration->date_demande->format('d/m/Y') }}</td>
        </tr>
    </table>

    <h2>Motif détaillé</h2>
    <div class="reason">{{ $exoneration->motif }}</div>

    <div class="notice">
        Cette demande est soumise à l’examen du responsable communal. Elle ne modifie
        pas le montant dû tant qu’elle n’a pas été approuvée puis inscrite dans le
        livre de comptes par le responsable financier.
    </div>
</body>
</html>
