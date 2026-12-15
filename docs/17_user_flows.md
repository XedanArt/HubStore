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
- Supprimer une franchise supprime ses sites en cascade (`onDelete: Cascade`) — avertir
  l'utilisateur avant toute suppression de franchise.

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

## 5. Rafraîchissement des données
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