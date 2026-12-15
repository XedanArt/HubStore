# 15 — Sécurité

## Couches de protection actuelles

### 1. Durcissement Electron (`src/main/index.ts`)
- `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`,
  `webSecurity: true` : le renderer n'a aucun accès Node/Prisma.
- `setWindowOpenHandler` : toute nouvelle fenêtre est refusée ; seules les URL http(s)
  peuvent ouvrir le navigateur système.
- `will-navigate` bloqué : la fenêtre ne peut pas être détournée vers du contenu distant.
- `devTools: !app.isPackaged` : pas de console en production.
- `app.requestSingleInstanceLock()` : instance unique (protège aussi le fichier SQLite).

### 2. IPC (`src/main/security.ts`)
- **Validation du senderFrame** : seuls `file://` (prod) et
  `http://localhost:5173` / `http://127.0.0.1:5173` (dev) sont acceptés comme
  émetteurs. Sinon : « Requête non autorisée ».
- **RBAC** : chaque canal déclare son niveau via `secureHandle`
  (`"public" | "session" | "ADMIN"`, USER=1 < ADMIN=2). Sinon : « Permissions
  insuffisantes ».
- **Masquage des erreurs** : le détail technique n'est renvoyé au renderer qu'en dev
  (`!app.isPackaged`) ; « Erreur interne » en production.

### 3. Authentification (`src/main/ipc/auth.ts`)
- Mot de passe haché (bcryptjs, 10 rounds) ; le hash ne quitte jamais le main process
  (select restreint côté Prisma).
- Message d'erreur identique « Identifiants incorrects » pour utilisateur inconnu ou
  mauvais mot de passe (pas d'énumération de comptes).
- `user:delete` refuse de supprimer le **dernier** ADMIN.
- ⚠️ Depuis le 15.12.2026 : `user:*` = ADMIN uniquement.

## Risques connus restants (à traiter un jour)
- **Session non persistée** : pas de reconnexion après redémarrage ; si une persistance
  est ajoutée, prévoir chiffrement + expiration + invalidation au logout.
- **Pas de policy de mot de passe** : aucun contrôle de robustesse à la création de
  compte (longueur minimale, bcrypt uniquement pour l'instant).
- **`role` en chaîne** : la DB n'impose pas la valeur ; un écrit direct hors app peut
  créer un rôle invalide. Le RBAC du main process fait confiance à cette chaîne.
- **Dead code** : `src/main/auth.ts` et `src/main/ipc/franchise.ts` — s'ils sont
  réactivés un jour par erreur, ils court-circuiteraient le RBAC (supprimer).
- **Prisma n'applique pas de limites de débit** : pas de throttling sur `auth:login`
  (force brute possible en local ; à prioriser si la base devient réseau).

## Règles pour les prochains développements
1. Tout canal IPC : via `secureHandle()` avec le niveau le **plus restrictif possible**.
2. Aucune donnée sensible (hash, session brute) ne sort du main process.
3. Toute nouvelle origine de dev fiable doit être ajoutée à `TRUSTED_DEV_ORIGINS` —
   jamais en accepter une par défaut.
4. `npx tsc --noEmit` doit rester propre : le typage du contrat IPC est une défense.