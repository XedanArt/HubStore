# 17 — User Flows (parcours utilisateur)

## 1. Connexion
1. `LoginPage` → `auth.store.login({ username, password })`.
2. Main process : select restreint + `bcrypt.compare`. Échec → message générique
   « Identifiants incorrects » (aucune énumération possible).
3. Succès → session ouverte côté main (`security.ts`) ; le renderer stocke le
   `SessionUser`.
4. `App.tsx` bascule Login → AppLayout. La session n'est **pas persistée** : à la
   fermeture de l'app, il faut se reconnecter.

## 2. Création d'une franchise puis d'un site
- Une franchise est créée via `franchise:create` (formulaire `CreateFranchiseForm`).
- Un site **doit** être rattaché à une franchise (`franchiseId` requis) : un site orphelin
  n'apparaît dans aucune liste et devient invisible dans l'UI.
- Supprimer une franchise supprime ses sites en cascade (`onDelete: Cascade`) — depuis la
  vue « Gestion des entrées » (`ManagePage`, ADMIN), la suppression est **explicite et
  transactionnelle** côté main (`franchise:delete` → sites → interventions) ;
  `window.confirm` avertit l'utilisateur avant toute suppression.

## 3. Création et résolution d'une intervention
1. Formulaire `CreateInterventionForm` → `intervention:create` : le `ticketNumber` est
   généré côté main **par franchise**, dans une `$transaction` (pas de doublon).
2. Résolution : `intervention:update` (main → `dbhandlers.ts`) marque `resolvedAt`.
3. La suppression d'un site entraîne en cascade la suppression de ses interventions.

## 4. Gestion des comptes (ADMIN uniquement depuis le 15.12.2026)
- `UsersPage` → `user:getAll` / `user:create` / `user:delete`.
- Un USER ordinaire reçoit « Permissions insuffisantes » sur ces canaux.
- Le dernier ADMIN ne peut pas être supprimé (verrou applicatif).
- Création de compte : le mot de passe est haché côté main (bcryptjs 10 rounds) avant
  stockage ; il ne transite jamais en clair par la base.

## 4bis. Gestion des entrées (ADMIN uniquement depuis le 15.12.2026)
- Vue `ManagePage` (carte Dashboard « Gestion des entrées », visible ADMIN uniquement).
- Suppressions : `franchise:delete` (cascade → sites → interventions), `site:delete`
  (cascade → interventions), `intervention:delete` (suppression simple).
- Chaque suppression passe par `secureHandle(..., "ADMIN", ...)` : un USER reçoit
  « Permissions insuffisantes ».
- Les cascades sont faites en `$transaction` côté main : tout ou rien, rollback atomique.
- La vue « Logs » (carte Dashboard) est un stub : contenu à implémenter plus tard.

## 5. Documentation PDF : consultation, ajout, suppression
- Vue `DocumentationPage` (carte Dashboard « Documentation », accessible à tout utilisateur
  connecté) : liste des documents, ajout d'un PDF (`doc:add`), consultation via une visionneuse
  intégrée (`doc:get` → Blob URL → `<iframe>`, révoquée à la fermeture).
- Suppression (« pour quand l'on se trompe ») : `doc:delete` retire la métadonnée **et** le
  fichier disque `userData/docs/doc-{id}.pdf`.

## 6. Pièces jointes d'intervention (jpeg/png)
- Vue `InterventionPage` : section « Pièces jointes » — sélection multiple de fichiers
  jpeg/png, envoi via `attachment:add` (le main valide mime **et** signature binaire, 10 Mo
  max par fichier).
- Vignettes affichées via `attachment:get` (Blob URL), lightbox au clic, suppression via
  `attachment:delete` (métadonnée + fichier disque).
- Supprimer une intervention (ou une franchise/site en cascade) retire aussi ses pièces
  jointes, métadonnées **et** fichiers disque.

## 7. Parcs informatiques
- Carte Dashboard « Parcs informatiques » (accessible à tout utilisateur connecté —
  décision à valider comme `doc:*`) → grille des franchises.
- Clic sur une franchise → **liste des configurations de parc nommées** de la franchise
  (`ParkConfig` : nom, nombre d'appareils, date de mise à jour) avec bouton « Nouvelle
  configuration », actions « Ouvrir le plan » / « Renommer » / « Supprimer » par carte.
- « Ouvrir le plan » → vue « Configuration du parc » (`ParkPage`) : canevas central,
  barre d'outils à droite (Switch, Baie de brassage, Serveur, PC Client, Dispatch, Borne,
  Box, Boîtier Cisco/Meraki, Écran…), drag & drop des appareils, persistance au drop
  (`park:create`), fiche appareil en boîte de dialogue (marque, modèle, n° série, notes,
  `park:update` / `park:delete`).
- Supprimer une franchise vide ses configurations de parc et leurs appareils
  (`Franchise 1—N ParkConfig 1—N ParkDevice`, cascade) ; supprimer une configuration
  retire ses appareils (`ParkConfig 1—N ParkDevice`, cascade).

## 8. Rafraîchissement des données
- Header → bouton « Actualiser » : `loadFranchises` + `loadSites` + `loadInterventions`.
- Il n'y a pas de temps réel / sync : les listes se rechargent par refetch complet
  (volumes petits, simplicité d'abord — voir `14_decisions.md`).

## Matrice des accès par rôle

| Action | USER | ADMIN |
|---|---|---|
| Voir franchises/sites/interventions | ✅ | ✅ |
| Créer franchise/site/intervention | ✅ | ✅ |
| Résoudre une intervention | ✅ | ✅ |
| Lister/créer/supprimer des comptes | ❌ | ✅ |
| Supprimer le dernier ADMIN | ❌ | ❌ (verrou) |
| Supprimer franchises/sites/interventions (cascade) | ❌ | ✅ |
| Consulter/ajouter une documentation PDF | ✅ | ✅ |
| Supprimer une documentation PDF | ✅ | ✅ |
| Pièces jointes d'intervention (jpeg/png) | ✅ | ✅ |
| Parcs informatiques | ✅ | ✅ |