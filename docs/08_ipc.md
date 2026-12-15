# 08 — IPC (contrat main ↔ renderer)

## Principe : un contrat unique
`src/shared/ipc.ts` est la **source unique de vérité** du contrat IPC. Il est importé par :
- le main process (`security.ts`, `ipc/*.ts`) — pour les noms de canaux et les payloads ;
- le preload (`src/preload/preload.ts`) — pour exposer l'API ;
- le renderer (`global.d.ts`, services, stores) — pour le typage.

**Règle : on ne crée jamais un canal IPC sans le déclarer dans `src/shared/ipc.ts`.**

## Contenu du contrat
- Types communs : `Role` (`"ADMIN" | "USER"`), `SessionUser`, `IpcResponse<T>`
  (`{ success, data?, error? }` — enveloppe standard de toutes les réponses).
- `CHANNELS` : objet `as const` listant les 13 canaux (auth, user, franchise, site,
  intervention). Le type `ChannelName` en découle.
- Payloads typés : `LoginPayload`, `CreateUserPayload`, `CreateFranchisePayload`,
  `CreateSitePayload`, `InterventionCreatePayload`, `InterventionUpdatePayload`.
- Row types : `UserRow`, `FranchiseRow`, `SiteRow`, `InterventionRow` (les dates sont
  typées `string` côté renderer).
- `HubstoreApi` : forme exacte de `window.hubstore` (groupes `db`, `auth`, `user`).

## Flux d'un appel typique
```
Composant React
  → store Zustand (ex: useFranchiseStore)
    → service (ex: FranchiseService.getAll)
      → window.hubstore.db.getFranchises()   [preload, contextBridge]
        → ipcRenderer.invoke("franchise:getAll")
          → secureHandle(channel, "session", handler)   [main]
            → validation senderFrame → RBAC → handler → Prisma
```

## Garde-fous côté main (voir `15_security.md`)
Chaque canal est enregistré via `secureHandle(channel, access, handler)` qui impose :
1. **Validation du senderFrame** : l'émetteur doit venir de `file://` (prod) ou
   `http://localhost:5173` / `http://127.0.0.1:5173` (dev Vite). Sinon
   « Requête non autorisée ».
2. **RBAC** : niveaux `"public"` | `"session"` | `"ADMIN"`. Sinon « Permissions
   insuffisantes ».
3. **Masquage des erreurs** : détail complet en dev seulement, « Erreur interne » en
   build packagé.

## Ajouter un nouveau canal — checklist
1. Ajouter le nom dans `CHANNELS` + les types payload/row dans `src/shared/ipc.ts`.
2. Étendre `HubstoreApi` dans le même fichier.
3. Implémenter le handler via `secureHandle()` avec le bon niveau d'accès.
4. Exposer la méthode dans `src/preload/preload.ts` (typed by `HubstoreApi`).
5. Consommer dans le renderer via un service, jamais en appel direct depuis un composant.