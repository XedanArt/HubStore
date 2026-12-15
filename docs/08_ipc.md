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
- `CHANNELS` : objet `as const` listant les 19 canaux (auth, user, franchise, site,
  intervention, doc). Le type `ChannelName` en découle.
- Payloads typés : `LoginPayload`, `CreateUserPayload`, `CreateFranchisePayload`,
  `CreateSitePayload`, `InterventionCreatePayload`, `InterventionUpdatePayload`,
  `AddDocumentPayload`.
- Row types : `UserRow`, `FranchiseRow`, `SiteRow`, `InterventionRow`, `DocumentRow`
  (les dates sont typées `string` côté renderer).
- `HubstoreApi` : forme exacte de `window.hubstore` (groupes `db`, `auth`, `user`, `docs`).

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

## Cas particulier : suppressions en cascade (ADMIN)

Trois canaux de suppression sont réservés aux administrateurs (`secureHandle(..., "ADMIN", ...)`)
et sont **explicites côté main**, en `$transaction` Prisma, indépendamment du
`onDelete: Cascade` du schéma (garanti même si le pragma `foreign_keys` était désactivé,
avec rollback atomique) :
- `franchise:delete` → supprime la franchise **et** ses sites **et** les interventions de ces sites.
- `site:delete` → supprime le site **et** ses interventions.
- `intervention:delete` → suppression simple de la ligne.

Le renderer consomme ces canaux via les actions `deleteFranchise` / `deleteSite` /
`deleteIntervention` des stores (`franchise.store.ts`, `site.store.ts`,
`intervention.store.ts`), exposées dans la vue « Gestion des entrées » (Admin).

## Cas particulier : documents binaires (PDF)
`doc:get` retourne un `ArrayBuffer` (pas un JSON) — `IpcResponse` sérialise via le
structured clone d'Electron, binaire compris. Côté renderer, le store crée une **Blob URL**
(`URL.createObjectURL`) affichée dans une `<iframe>` (viewer PDF natif de Chromium) et la
**révoque** (`URL.revokeObjectURL`) à la fermeture de la visionneuse. Ne jamais stocker de
binaire en base : métadonnées en BDD + fichier sur disque (voir `src/main/ipc/docs.ts`).