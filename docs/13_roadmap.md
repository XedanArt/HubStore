# 13 — Roadmap

Ce fichier est la source de vérité des priorités produit : **ne pas dupliquer**
cette liste ailleurs, la mettre à jour ici.

## Fonctionnalités présentes (au 17.12.2026)
- Se connecter (authentification, RBAC ADMIN/USER).
- Créer des entrées : Franchise, Site, Intervention.
- Résoudre des interventions laissées en attente.
- Supprimer une documentation PDF (liste des documents).
- Pièces jointes sur les interventions (jpeg/png, 10 Mo max, vérifiées par signature).
- Parcs informatiques : canevas d'appareils par franchise (vue « Configuration du parc »).
- Accès à la vue Dashboard : cartes « Interventions », « Documentation » et « Parcs
  informatiques » pour tous ; cartes ADMIN « Gérer les utilisateurs », « Gestion des entrées »
  (suppressions en cascade) et « Logs » (journal système filtrable, 17.12.2026).
- Boutons dans le Header : Accueil, Actualisation, thème clair/sombre.
- Bouton « ← Retour » unifié vers le Dashboard sur toutes les vues du dashboard
  (composant partagé `src/renderer/src/components/BackToDashboard.tsx`, 17.12.2026).

## État des principaux items (au 17.12.2026)

### Fait ✅
- **Logs système (17.12.2026)** : journal d'activité réel — modèle Prisma `Log` +
  migration, `recordLog` fire-and-forget instrumentant auth (login/logout), utilisateurs,
  entrées (franchise/site/intervention, résolution), documentation, pièces jointes et
  parcs informatiques. Vue « Logs » (ADMIN) : chips de catégories FR, recherche,
  pagination 50/page, dates fr-FR. Pas de purge (à envisager plus tard).
- **Navigation dashboard (17.12.2026)** : bouton « ← Retour » (composant partagé
  `BackToDashboard`) sur toutes les vues du dashboard — utilisateurs, gestion des
  entrées, logs, interventions, documentation, parcs informatiques.
- **Auth / RBAC** : login bcrypt, sessions en mémoire, `user:*` réservé ADMIN,
  verrou « dernier ADMIN non supprimable » (batch sécurité P0 du 15.12.2026).
- **Contrat IPC typé** : `src/shared/ipc.ts` comme source unique de vérité.
- **Durcissement Electron** : contextIsolation + sandbox, blocage navigation/window.open,
  DevTools désactivés en production, verrou d'instance unique.
- **Transactions** : numérotation des tickets dans `$transaction`.
- **Dashboard ADMIN (15.12.2026)** : création/suppression d'utilisateurs (`UsersPage`),
  « Gestion des entrées » avec suppressions en cascade franchise → sites → interventions
  (transactions Prisma côté main, canaux ADMIN) ; carte « Logs » branchée sur la vue
  stub → remplacée par la vraie vue le 17.12.2026.
- **Documentation (PDF)** : bouton dans le Dashboard → liste des documents, ajout de PDF,
  suppression, visionneuse intégrée (partiel : la roadmap prévoyait un bloc dans la Sidebar).
- **Pièces jointes interventions (16.12.2026)** : jpeg/png uniquement, validées par magic
  bytes côté main, 10 Mo max, stockage hors base, nettoyage disque sur suppression en cascade.
- **Parcs informatiques (16.12.2026)** : carte Dashboard → grille des franchises → vue
  « Configuration du parc » (canevas drag & drop, barre d'outils, fiche appareil). Accessible
  à tout utilisateur connecté (partiel : la roadmap prévoyait un bloc « Parc informatique »
  au-dessus de la liste des interventions d'un site).

### À faire 📋
- Notifications.
- Synchronisation distante (multi-sites / multi-postes).
- Blocs Rendez-vous / Urgence dans l'UI.
- ~~Blocs Documentation dans l'UI~~ ⚠️ Partiellement fait le 15.12.2026 : accès via carte
  Dashboard (pas via la Sidebar, comme prévu initialement).
- ~~Parc informatique (inventaire matériel).~~ ✅ Fait le 16.12.2026 (via carte Dashboard →
  ParkPage ; le plan « Par Franchise » remplace le plan « par site » prévu initialement).
  Affiné le 16.12.2026 : configurations de parc **nommées** par franchise
  (`ParkConfig` : liste, création, renommage, suppression) au lieu d'un plan unique.
- ~~Consolidation du doublon `pages/` vs `views/` côté renderer.~~ ✅ Fait le 15.12.2026 (`pages/` supprimé).
- ~~Suppression du dead code (`src/main/auth.ts`, `src/main/ipc/franchise.ts`).~~ ✅ Fait le 15.12.2026.
- Packaging binaire (premier test `electron-builder` complet — voir `10_build_and_release.md`).

## Comment contribuer
Tout élément ajouté à la roadmap doit être répercuté dans `docs/13_roadmap.md`
(date + statut), et un changelog daté créé dans `docs/changelogs/` au moment où un item
passe à l'état « fait ».