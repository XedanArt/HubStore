# 04 — Renderer (interface React)

Le renderer est l'application React 19 chargée dans la fenêtre Electron. Il tourne dans un
contexte **isolé et sandboxé** : aucun accès Node.js ni Prisma directement.
Toute donnée passe par `window.hubstore` (voir `08_ipc.md`).

## Emplacement
`src/renderer/` — point d'entrée HTML : `src/renderer/index.html`, bootstrap React : `src/renderer/src/main.tsx`.

## Structure de `src/renderer/src/`
- `App.tsx` : composant racine. Gère l'affichage conditionnel Login → App (selon la session).
- `main.tsx` : point de montage React (createRoot).
- `layout/` : coque de l'application une fois connecté.
  - `AppLayout.tsx` : assemble Header + Sidebar + MainView.
  - `Header.tsx` : barre du haut, bouton « Actualiser » (recharge franchises/sites/interventions).
  - `Sidebar.tsx` : navigation et sélection franchise/site.
  - `MainView.tsx` : zone centrale qui affiche la vue active.
- `views/` : écrans fonctionnels (auth, create, dashboard, home, intervention, site).
  - `views/dashboard/DocumentationPage.tsx` : fonctionnalité « Documentation » (liste de PDF +
    visionneuse intégrée), accessible depuis une carte du Dashboard.
  (L'ancien dossier `pages/`, doublon de première génération, a été supprimé le
  15.12.2026 — voir `14_decisions.md`.)
- `services/` : couche d'accès aux données. Chaque service encapsule les appels
  `window.hubstore.*` et dépaquette la réponse `IpcResponse` (extraction de `res.data`).
- `store/` : stores Zustand (voir `16_state_management.md`).
- `types/` : types spécifiques au renderer (`database.ts`, `ipc.ts`, `index.ts`).
- `global.d.ts` : déclare `window.hubstore` typé avec `HubstoreApi` (importé depuis
  `src/shared/ipc.ts` — source unique de vérité).

## Configuration
- `vite.config.ts` : alias `@/` → `src/`, port 5173 strict (`strictPort: true`), build vers
  `dist/renderer/`, `base: "./"` (obligatoire pour le chargement en `file://` en production).
- `tailwind.config.cjs` + `postcss.config.cjs` : TailwindCSS 4 via PostCSS.
- `index.css` : directives Tailwind + styles globaux.

## Règles à respecter
1. Ne jamais appeler `ipcRenderer` directement depuis le renderer : toujours passer par un
   service ou le `window.hubstore` typé.
2. Toute nouvelle donnée partagée main ↔ renderer doit être typée dans `src/shared/ipc.ts`
   d'abord, puis consommée ici.
3. Les stores ne contiennent pas de logique IPC complexe : ils délèguent aux services.