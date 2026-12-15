# 12 — Troubleshooting

## « Requête non autorisée » sur un canal IPC
La validation du senderFrame (`src/main/security.ts`) a refusé l'émetteur.
Causes probables :
- Le renderer est chargé depuis une origine non listée dans `TRUSTED_DEV_ORIGINS`
  (ex. port Vite changé, ou accès via 127.0.0.1 au lieu de localhost).
- Navigation de la fenêtre vers une page distante (bloquée aussi par `will-navigate`).
→ Corriger l'origine côté Vite ou l'ajouter à `TRUSTED_DEV_ORIGINS` (dev uniquement).

## « Permissions insuffisantes »
Le RBAC de `secureHandle()` a bloqué l'appel : la session courante n'a pas le rôle requis
(par exemple `user:*` exige ADMIN depuis le 15.12.2026).
→ Vérifier le rôle dans la session (`auth:session`) et le niveau d'accès déclaré du canal.

## Écran blanc au démarrage
- Console DevTools désactivée en build packagé (`devTools: !app.isPackaged`) : tester
  d'abord en `npm run dev`.
- Historique récent : stores qui stockaient `{ success, data }` au lieu de `data`
  (corrigé le 17.09.2026 — voir changelog B). Les services doivent dépaqueter `res.data`.

## «数据库 is locked» / SQLITE_BUSY
Deux instances partagent la même base. Le verrou d'instance unique
(`app.requestSingleInstanceLock()`) doit l'empêcher ; s'il survient, tuer les processus
`electron.exe` résidus (Task Manager) avant de relancer.

## Erreurs TypeScript fantômes après refactor
- `npm install` régénère le client Prisma (postinstall). Si `@prisma/client` semble
  périmé : `npx prisma generate`.
- Vérifier la cohérence avec le contrat : `npx tsc --noEmit` doit rester **100 % propre**.

## Le renderer ne se met pas à jour en dev
- Vite HMR : port 5173 strict. Si un autre process occupe le port, `npm run dev` échoue
  visiblement — libérer le port.
- Stale build : `rm -r dist` puis relancer `npm run dev`.

## Mot de passe admin perdu / compte ADMIN manquant
`npm run create-admin` (`scripts/createAdmin.mjs`) crée ou réinitialise un compte ADMIN.

## Bon réflexe général
1. `npx tsc --noEmit` (types propres).
2. `npm run dev` et lire la console du main process (les erreurs IPC y sont loggées
   avec le canal concerné).
3. `npx prisma studio` pour vérifier l'état de la base.