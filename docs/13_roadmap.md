# 13 — Roadmap

La source de vérité des priorités produit est `docs/changelogs/roadmap.md` : **ne pas dupliquer**
cette liste ici, la mettre à jour à sa source.

## État des principaux items (au 15.12.2026)

### Fait ✅
- **Auth / RBAC** : login bcrypt, sessions en mémoire, `user:*` réservé ADMIN,
  verrou « dernier ADMIN non supprimable » (batch sécurité P0 du 15.12.2026).
- **Contrat IPC typé** : `src/shared/ipc.ts` comme source unique de vérité.
- **Durcissement Electron** : contextIsolation + sandbox, blocage navigation/window.open,
  DevTools désactivés en production, verrou d'instance unique.
- **Transactions** : numérotation des tickets dans `$transaction`.

### À faire 📋
- Pièces jointes sur les interventions.
- Notifications.
- Synchronisation distante (multi-sites / multi-postes).
- Blocs Rendez-vous / Urgence / Documentation dans l'UI.
- Parc informatique (inventaire matériel).
- ~~Consolidation du doublon `pages/` vs `views/` côté renderer.~~ ✅ Fait le 15.12.2026 (`pages/` supprimé).
- ~~Suppression du dead code (`src/main/auth.ts`, `src/main/ipc/franchise.ts`).~~ ✅ Fait le 15.12.2026.
- Packaging binaire (premier test `electron-builder` complet — voir `10_build_and_release.md`).

## Comment contribuer
Tout élément ajouté à la roadmap doit être répercuté dans `docs/changelogs/roadmap.md`
(date + statut), et un changelog daté créé dans `docs/changelogs/` au moment où un item
passe à l'état « fait ».