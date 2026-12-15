# 16 — State Management (Zustand)

## Pattern général
```
Composant React → store Zustand → service → window.hubstore → IPC main process
```
Les stores Zustand 5 (`create<StoreName>()`) contiennent l'état et les actions ;
la logique IPC vit dans les services ; aucun appel `window.hubstore` direct depuis un
composant.

## Stores (`src/renderer/src/store/`)

### `auth.store.ts`
- État : `user` (SessionUser | null).
- Actions : `login(payload)`, `logout()`, sélecteur `isAdmin`.
- `logout()` appelle **aussi** `window.hubstore.auth.logout()` : la session du main
  process doit être vidée côté main, pas seulement côté renderer.

### `franchise.store.ts`
- État : liste des franchises (avec leurs sites), franchise sélectionnée, site sélectionné.
- Exporte les types `Franchise` / `Site` consommés par d'autres stores/composants.
- `loadFranchises()` : **refetch complet** après chaque création (simple et sûr ;
  la liste est petite).

### `site.store.ts`
- État : sites filtrés par la franchise sélectionnée.
- `loadSites()` : rechargé via le Header (bouton « Actualiser ») et à la sélection.

### `intervention.store.ts`
- État : interventions (triées date desc côté main), ticket sélectionné.
- Actions : chargement, création (ticketNumber auto côté main), résolution
  (`updateIntervention`).

### `ui.store.ts`
- État d'interface transverse : vue active, overlays, messages.

### `theme.store.ts`
- Thème clair/sombre, persistance du choix.

## Règles
1. Un store ne contient pas de mapping `IpcResponse` : c'est le service qui dépaquette
   (`res.success ? res.data : erreur`) et lève une erreur en cas d'échec.
2. Les types d'état viennent de `src/shared/ipc.ts` (row types) — jamais redéclarés à
   la main dans un store.
3. Après une mutation qui change une liste affichée ailleurs, préférer un refetch ciblé
   (pattern `loadFranchises` / `loadSites` / `loadInterventions`) plutôt qu'une mise à
   jour optimiste fragile.