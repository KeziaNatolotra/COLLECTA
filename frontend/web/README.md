# COLLECTA Commun — Frontend

Interface React + TypeScript + Vite de l'application de gestion des taxes et redevances locales.
Le backend Laravel (dossier `../backend`) n'est pas concerné par ce dossier.

## Démarrage

```bash
npm install
cp .env.example .env     # puis adapter VITE_API_URL si le backend n'est pas sur http://localhost:8000
npm run dev              # http://localhost:5173
npm run build            # vérification TypeScript + build de production dans dist/
npm run lint
```

## Structure du projet

```
src/
├── main.tsx                 Point d'entrée (styles globaux + <App />)
├── app/
│   ├── App.tsx              BrowserRouter
│   └── router.tsx           Assemble les routes de chaque fonctionnalité
├── features/                Un dossier par domaine métier
│   └── <feature>/
│       ├── pages/           Écrans (+ leur CSS)
│       ├── components/      Composants propres à la fonctionnalité
│       └── routes.tsx       Routes de la fonctionnalité
├── layouts/
│   ├── AppLayout/           Layout connecté : AppLayout, Sidebar, Header
│   └── AuthLayout/          Layout des pages de connexion
├── components/              Composants partagés
│   ├── ui/                  Loading, Modal, ConfirmModal
│   ├── guards/              ProtectedRoute, PermissionButton
│   └── resource/            ResourcePage (page générique liste / détail / formulaire)
├── services/                api.ts (instance axios), offlineSync.ts
├── styles/                  CSS globaux
└── types/                   Types TypeScript partagés
```

Fonctionnalités : `auth`, `dashboard`, `users`, `roles`, `permissions`, `contribuables`,
`contribuable-types`, `taxes`, `periodicites`, `affectations`, `obligations`, `exonerations`,
`payments`, `receipts`, `transactions`, `qr`, `agents`, `zones`, `fokontany`, `marches`,
`emplacements`, `controls`, `reports`, `notifications`, `audit`, `profile`, `offline`.

## Conventions

- Alias d'import : `@/` correspond à `src/` (ex. `import api from "@/services/api"`).
  Les imports dans le même dossier restent relatifs (`./Fichier`).
- Ajouter une page : créer le fichier dans `features/<feature>/pages/`, puis déclarer la route
  dans `features/<feature>/routes.tsx`.
- Ajouter une fonctionnalité : créer `features/<nouvelle>/` avec son `routes.tsx`, puis l'ajouter
  dans `src/app/router.tsx`.
- L'URL de l'API se règle avec la variable `VITE_API_URL` (voir `.env.example`).
- La langue par défaut est le malgache. Le sélecteur d'en-tête mémorise le choix malgache/français dans le navigateur et le transmet à l'API avec `X-App-Language`.
