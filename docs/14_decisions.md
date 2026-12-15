# 14 — Decisions (ADR courts)

Format : une décision par section — contexte, décision, conséquences.
Pour les nouvelles décisions, ajouter une section en haut, avec la date.

## 2026-12-15 — RBAC centralisé via secureHandle
- **Contexte** : les handlers IPC n'imposaient aucun contrôle d'accès ; `user:*` était
  accessible à tout utilisateur connecté.
- **Décision** : tout canal est déclaré via `secureHandle(channel, access, handler)` avec
  un niveau `"public" | "session" | "ADMIN"` ; la hiérarchie des rôles (USER=1, ADMIN=2)
  vit dans `src/main/security.ts`.
- **Conséquences** : `user:*` est désormais ADMIN uniquement ; impossible d'oublier un
  contrôle d'accès sur un nouveau canal (wrapper obligatoire).

## 2026-12-15 — Contrat IPC unique et typé
- **Contexte** : noms de canaux et payloads dupliqués entre main, preload et renderer.
- **Décision** : `src/shared/ipc.ts` est la source unique de vérité (CHANNELS, payloads,
  row types, `HubstoreApi`).
- **Conséquences** : un nouveau canal impose de passer d'abord par ce fichier ; le type
  `window.hubstore` ne peut plus diverger de l'implémentation.

## 2026-12-15 — esbuild pour main/preload, Vite pour le renderer
- **Contexte** : besoin de builds rapides côté main sans bundle lourd Node.
- **Décision** : esbuild compile `src/main`, `src/ipc`, `src/preload` (preload en CJS à
  cause de sandbox) ; Vite/React gère le renderer.
- **Conséquences** : pas de tree-shaking cross-frontières ; la cohérence des types est
  assurée par `tsc --noEmit` (à garder 100 % propre).

## 2026-12-15 — bcryptjs plutôt que bcrypt natif
- **Contexte** : le module natif `bcrypt` casse à chaque upgrade d'Electron/Node (ABI).
- **Décision** : `bcryptjs` (pur JS, 10 rounds).
- **Conséquences** : coût CPU légèrement supérieur, mais zéro problème de binaire natif
  dans le build Electron.

## 2026-12-15 — Numérotation des tickets dans $transaction
- **Contexte** : lecture « dernier ticket » puis create = course critique.
- **Décision** : la numérotation de `ticketNumber` par franchise s'effectue dans une
  `$transaction` Prisma.
- **Conséquences** : pas de doublon de ticket même en création rapprochée.

## 2026-12-15 — Session non persistée
- **Contexte** : choix de simplicité pour le batch sécurité P0.
- **Décision** : la session vit en mémoire dans le main process ; elle est perdue à la
  fermeture de l'app.
- **Conséquences** : pas de « remember me », pas de reconnexion après redémarrage. Si la
  roadmap demande une persistance, prévoir chiffrement et expiration.

## 2026-12-15 — `role` en chaîne, pas d'enum Prisma
- **Contexte** : SQLite + Prisma ne portent pas bien les enums partagés avec SQLite.
- **Décision** : `role` est une `String` (défaut `"USER"`) ; la contrainte est
  applicative (RBAC main process).
- **Conséquences** : la base n'interdit pas une valeur de rôle invalide si quelqu'un
  écrit directement dans la DB — le contrôle ne fait confiance qu'au main process.

## En attente de consolidation ⚠️
- **Doublon `pages/` vs `views/`** côté renderer : deux générations de pages coexistent
  (pages = anciennes, views = actives). Décision de consolidation à prendre, puis
  supprimer l'ancienne.

## Consolidé ✅
- **Dead code** : `src/main/auth.ts` et `src/main/ipc/franchise.ts` supprimés le
  15.12.2026 (jamais importés ; les canaux franchise vivent dans `ipc/dbhandlers.ts`).