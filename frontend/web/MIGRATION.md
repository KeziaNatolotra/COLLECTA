# Réorganisation du frontend — correspondances

Aucune modification du backend. Les routes, les appels API et le comportement des écrans sont inchangés
(99 routes identiques, mêmes composants, même ordre de chargement des CSS).

## Où sont passés les anciens fichiers

| Avant | Après |
|---|---|
| `src/App.tsx` | `src/app/App.tsx` + `src/app/router.tsx` + `src/features/*/routes.tsx` |
| `src/api.ts` | `src/services/api.ts` |
| `src/pages/<x>/*` | `src/features/<x>/pages/*` |
| `src/pages/Dashboard*.tsx/.css` | `src/features/dashboard/pages/` |
| `src/pages/ResourcePage.tsx/.css` | `src/components/resource/` |
| `src/components/<x>/*` | `src/features/<x>/components/*` (`paiements` → `payments`, `recus` → `receipts`) |
| `src/components/layout/*` + `Header.tsx` | `src/layouts/AppLayout/` |
| `src/layouts/AuthLayout.tsx` | `src/layouts/AuthLayout/AuthLayout.tsx` |
| `Loading`, `Modal`, `ConfirmModal` | `src/components/ui/` |
| `ProtectedRoute`, `PermissionButton` | `src/components/guards/` |

## Supprimé (inutile)

- `src/App.css`, `src/index.css`, `src/assets/*` : restes du gabarit Vite, jamais importés.
- `src/components/Layout.tsx`, `src/components/Sidebar.tsx`, `src/layouts/DashboardLayout.tsx` :
  simples ré-exports, remplacés par des imports directs.

## Petites corrections

- `ContribuableEdit.css` : le fichier s'appelait `contribuableEdit.css` alors que l'import utilisait
  `ContribuableEdit.css`. Cela fonctionnait sous Windows mais cassait le build sur Linux/macOS (CI, serveur).
  Le fichier est renommé.
- `VITE_API_URL` (optionnel) remplace l'URL `http://localhost:8000` écrite en dur ; la valeur par défaut est inchangée.
- `index.html` : `lang="fr"` et titre « COLLECTA Commun ».

## Fichiers conservés mais non utilisés

Ils ne sont reliés à aucune route ni à aucune page. Ils sont gardés tels quels pour ne rien perdre ; à supprimer
ou à brancher quand vous voulez.

- Composants : `AffectationList`, `ContribuableList`, `AddObligationForm`, `ObligationList`, `PaiementList`,
  `AddPeriodiciteForm`, `PeriodiciteList`, `RecuList`, `AddTaxeForm`, `TaxeList`, `EditUserForm`, `UserList`,
  `Modal`, `ConfirmModal`, `PermissionButton`
- Pages : `ContribuableObligations`, `ContribuablePayments`, `ContribuableReceipts`, `PaymentDetail`,
  `PaymentVerify`, `Receipt*`, `Transaction*`
- Types : `src/types/*` sauf `Taxe.ts`
