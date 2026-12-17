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
    visionneuse intégrée + suppression), accessible depuis une carte du Dashboard.
  - `views/dashboard/ParkPage.tsx` : fonctionnalité « Parcs informatiques » en trois
    étapes (grille des franchises → liste des configurations de parc nommées de la
    franchise, avec création/renommage/suppression → canevas d'appareils drag & drop
    par configuration (accrochage des appareils aux points d'ancrage d'une grille de
    32 px, 17.12.2026), barre d'outils à droite, fiche appareil en boîte de dialogue),
    accessible depuis une carte du Dashboard.
  - `views/dashboard/InterventionPage.tsx` : section pièces jointes (jpeg/png) pour les
    interventions.
  (L'ancien dossier `pages/`, doublon de première génération, a été supprimé le
  15.12.2026 — voir `14_decisions.md`.)
- `services/` : couche d'accès aux données. Chaque service encapsule les appels
  `window.hubstore.*` et dépaquette la réponse `IpcResponse` (extraction de `res.data`).
  Services : `franchise`, `site`, `intervention`, `document`, `attachment`, `park` (+ `user`).
- `store/` : stores Zustand (voir `16_state_management.md`) : `auth`, `franchise`, `site`,
  `intervention`, `theme`, `ui`, `document`, `attachment`, `park`.
- `types/` : types spécifiques au renderer (`database.ts`, `ipc.ts`, `index.ts`).
- `global.d.ts` : déclare `window.hubstore` typé avec `HubstoreApi` (importé depuis
  `src/shared/ipc.ts` — source unique de vérité).

## Configuration
- `vite.config.ts` : alias `@/` → `src/`, port 5173 strict (`strictPort: true`), build vers
  `dist/renderer/`, `base: "./"` (obligatoire pour le chargement en `file://` en production).
- `tailwind.config.cjs` + `postcss.config.cjs` : TailwindCSS 4 via PostCSS. La config
  JS n'est PAS autochargée en v4 : c'est `@config "./tailwind.config.cjs";` dans
  `index.css` qui l'active (sinon les couleurs custom ne sont pas générées).
- `index.css` : directives Tailwind (`@import "tailwindcss"`, `@config`) + variables de
  thème (`html.theme-light` / `html.theme-dark`) + classes de composant.

## Règles à respecter
1. Ne jamais appeler `ipcRenderer` directement depuis le renderer : toujours passer par un
   service ou le `window.hubstore` typé.
2. Toute nouvelle donnée partagée main ↔ renderer doit être typée dans `src/shared/ipc.ts`
   d'abord, puis consommée ici.
3. Les stores ne contiennent pas de logique IPC complexe : ils délèguent aux services.