# 11 — Commandes de développement

## Dev quotidien
- `npm run dev` — build initial du renderer (Vite) + watches esbuild (main, ipc, preload) + Electron (npm-run-all / concurrently / wait-on).

## Vérification des types
- `npx tsc --noEmit` — doit rester **100 % propre** (le contrat IPC de `src/shared/ipc.ts` est une défense : voir `08_ipc.md`).

## Base de données
- `npx prisma studio` — exploration visuelle de la base.
- `npx prisma migrate dev --name <nom>` — nouvelle migration (dev).
- `npx prisma generate` — régénération manuelle du client (automatique via postinstall).
- `npm run create-admin` — crée ou corrige un compte ADMIN (`scripts/createAdmin.mjs`).

## Build & release
- `npm run build` — enchaîne build:renderer (Vite) + build:main + build:preload + build:ipc (esbuild → `dist/`).
- `npx electron-builder` — empaquette l'application Windows (sortie `release/`).

## Nettoyage
- `rm -r dist` — artefacts obsolètes (prévenir avant un build propre si doute).
- `rm -r release` — anciens installateurs.

## Bon à savoir
- Port Vite 5173 strict (`strictPort`) : le main process fait confiance à cette origine en dev (`TRUSTED_DEV_ORIGINS`).
- `npm install` régénère le client Prisma (postinstall) : ne pas s'en plaindre, c'est voulu.
- Détails de build : `10_build_and_release.md`. Dépannage : `12_troubleshooting.md`.