///////////////////////////////////////
///////////////////////////////////////
UI/ CSS/ STYLES :
///////////////////////////////////////
- Refactor de la MainView - HomePage, affichage des "Dernières interventions" dans un trail (carousel) horizontal + Affichage d'un bloc en dessous affichant d'autres informations (à définir) --> limiter le nombre d'interventions visibles dans le carousel (10-20 max)
- Chercher des composants plus esthétiques (barre scrollable)

///////////////////////////////////////
///////////////////////////////////////
FONCTIONNALITÉS BLOCS :
///////////////////////////////////////
SIDEBAR
- Création d'un bloc "Rendez-vous" sous "Franchises"
  --> implique la création d'une nouvelle table

- Création d'un bloc "Urgence" sous "Rendez-vous"
  --> implique le rajout d'un bouton dans le formulaire de création d'intervention pour appliquer un état d'Urgence
  --> ajouter la possibilité de classifier une inter en urgence post création ?

- Création d'un bloc "Documentation"
  --> création d'une visionneuse de PDF intégrée
  ✅ Partiellement fait le 15.12.2026 : accès via une carte du Dashboard (pas via la
  Sidebar), liste + ajout de PDF + visionneuse intégrée (iframe/Blob URL).

SITES :
- ~~Ajout d'un bloc "Parc informatique" au dessus de la liste des interventions --> implique un champ parc informatique détaillé dans le formulaire de création de site~~
  ✅ Fait le 16.12.2026 sous une autre forme : carte Dashboard « Parcs informatiques » →
  grille des franchises → liste des configurations de parc nommées → canevas drag & drop +
  fiche appareil (ParkPage en 3 étapes). Le plan « Par Franchise » remplace le plan « par site ».
  Affinement du 16.12.2026 (2e lot) : une franchise peut posséder plusieurs configurations
  nommées (modèle ParkConfig, CRUD complet).
  Affinement du 17.12.2026 : les appareils du canevas s'accrochent aux points d'ancrage
  d'une grille de 32 px (drag & drop + placement initial alignés sur la grille).

///////////////////////////////////////
///////////////////////////////////////
FONCTIONNALITÉS MAJEURES :
///////////////////////////////////////
- ~~Système d'authentification admin/user~~ ✅ Fait le 15.12.2026 (RBAC ADMIN/USER, voir changelog)
- Actualisation automatique du logiciel après saisie d'une entrée (+timer ?)
- Capslock automatique à la création d'une franchise (uniformisation des noms de franchises)
- Permettre la gestion des entrées via clic droit ou un formulaire dédié (button) ?
- Interdire les doublons (franchises, sites, interventions)
- Ajout de règles de format, nombre de caractères, type de caractères, etc.
- Rajout des fonctionnalités admin et user avant création du système d'authentification
  --> ~~bloc query pour (admin)~~
  --> ~~création et gestion des utilisateurs (admin)~~ ✅ Fait le 15.12.2026 (vue « Gérer les utilisateurs »)
  --> ~~gérer les entrées~~ ✅ Partiellement fait le 15.12.2026 : suppression en cascade des
  franchises/sites/interventions (ADMIN, vue « Gestion des entrées ») ; reste à faire :
  justification obligatoire si suppression côté USER

///////////////////////////////////////
///////////////////////////////////////
AUTRES :
///////////////////////////////////////
- Créer le binaire

///////////////////////////////////////
///////////////////////////////////////
SÉCURITÉ :
///////////////////////////////////////
- Vérification et application des bonnes pratiques de sécurité