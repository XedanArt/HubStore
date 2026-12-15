# 13 — Roadmap

La source de vérité des priorités produit est `docs/changelogs/roadmap.md` : **ne pas dupliquer**
cette liste ici, la mettre à jour à sa source.

## Fonctionnalités présentes (au 15.12.2026)
- Se connecter (authentification, RBAC ADMIN/USER).
- Créer des entrées : Franchise, Site, Intervention.
- Résoudre des interventions laissées en attente.
- Accès à la vue Dashboard : cartes « Interventions » et « Documentation » pour tous ;
  cartes ADMIN « Gérer les utilisateurs », « Gestion des entrées » (suppressions en cascade)
  et « Logs » (vue stub, contenu à venir).
- Boutons dans le Header : Accueil, Actualisation, thème clair/sombre.

## État des principaux items (au 15.12.2026)

### Fait ✅
- **Auth / RBAC** : login bcrypt, sessions en mémoire, `user:*` réservé ADMIN,
  verrou « dernier ADMIN non supprimable » (batch sécurité P0 du 15.12.2026).
- **Contrat IPC typé** : `src/shared/ipc.ts` comme source unique de vérité.
- **Durcissement Electron** : contextIsolation + sandbox, blocage navigation/window.open,
  DevTools désactivés en production, verrou d'instance unique.
- **Transactions** : numérotation des tickets dans `$transaction`.
- **Dashboard ADMIN (15.12.2026)** : création/suppression d'utilisateurs (`UsersPage`),
  « Gestion des entrées » avec suppressions en cascade franchise → sites → interventions
  (transactions Prisma côté main, canaux ADMIN) ; carte « Logs » branchée sur la vue stub.
- **Documentation (PDF)** : bouton dans le Dashboard → liste des documents, ajout de PDF,
  visionneuse intégrée (partiel : la roadmap prévoyait un bloc dans la Sidebar).

### À faire 📋
- Pièces jointes sur les interventions.
- Notifications.
- Synchronisation distante (multi-sites / multi-postes).
- Blocs Rendez-vous / Urgence dans l'UI.
- ~~Blocs Documentation dans l'UI~~ ⚠️ Partiellement fait le 15.12.2026 : accès via carte
  Dashboard (pas via la Sidebar, comme prévu initialement).
- Parc informatique (inventaire matériel).
- ~~Consolidation du doublon `pages/` vs `views/` côté renderer.~~ ✅ Fait le 15.12.2026 (`pages/` supprimé).
- ~~Suppression du dead code (`src/main/auth.ts`, `src/main/ipc/franchise.ts`).~~ ✅ Fait le 15.12.2026.
- Packaging binaire (premier test `electron-builder` complet — voir `10_build_and_release.md`).

## Comment contribuer
Tout élément ajouté à la roadmap doit être répercuté dans `docs/changelogs/roadmap.md`
(date + statut), et un changelog daté créé dans `docs/changelogs/` au moment où un item
passe à l'état « fait ».