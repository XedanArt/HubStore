# 18 — Onboarding : reprendre le projet en main

Guide pratique pour quelqu'un qui découvre HubStore ou qui n'y a pas touché depuis longtemps.
Objectif : être autonome en une journée. Chaque section renvoie au doc de détail.

## 0. Prérequis
- Node.js 20.x (le projet est testé sur v20.20.2) + npm 10.x.
- Rien d'autre : SQLite est embarqué via Prisma, pas de serveur à installer.

## 1. Premier lancement (5 minutes)
```bash
git clone <repo> && cd HubStore
npm install          # le postinstall lance prisma generate automatiquement
npx prisma migrate deploy   # crée prisma/dev.db et applique toutes les migrations
npm run create-admin        # crée le compte ADMIN initial
npm run dev          # builds init + watches + Electron (voir 11_dev_commands.md)
```
- `prisma/dev.db` n'est **plus versionné** (gitignoré depuis le 17.12.2026) : il est
  recréé par `npx prisma migrate deploy` (les migrations SQL sont versionnées).
- Connexion : un compte ADMIN doit être créé via `npm run create-admin`.
- La base de dev est `prisma/dev.db` (SQLite, voir `07_database.md`).
- Vérification avant toute modif : `npx tsc --noEmit` doit être **100 % propre**.

## 2. Carte des dossiers — « où est quoi ? »

| Chemin | Rôle | Doc de détail |
|---|---|---|
| `src/main/` | Processus Electron : fenêtre, base, sécurité | `05_main_process.md` |
| `src/main/index.ts` | Bootstrap : fenêtre durcie, instance unique | `05` |
| `src/main/security.ts` | **Cœur sécurité** : session + `secureHandle` (RBAC) | `15_security.md` |
| `src/main/database.ts` | Singleton client Prisma | `07_database.md` |
| `src/main/ipc/dbhandlers.ts` | Tous les handlers métier (user/franchise/site/intervention) | `06_backend.md` |
| `src/main/ipc/docs.ts` | Handlers documentation PDF (`doc:list` / `doc:add` / `doc:get`) | `08_ipc.md` |
| `src/main/ipc/auth.ts` | Login / logout / session | `06_backend.md` |
| `src/main/ipc/logs.ts` | Journal d'activité : `recordLog` + handler `log:list` (ADMIN) | `08_ipc.md` |
| `src/shared/ipc.ts` | **Contrat IPC : source unique de vérité** | `08_ipc.md` |
| `src/preload/preload.ts` | Pont typé `window.hubstore` | `08_ipc.md` |
| `src/renderer/src/` | App React (views/, layout/, store/, services/) | `04_renderer.md`, `16_state_management.md` |
| `prisma/schema.prisma` | Schéma de la base (9 modèles : User, Franchise, Site, Intervention, Attachment, ParkConfig, ParkDevice, Document, Log) | `07_database.md` |
| `scripts/` | Builds esbuild, seed, create-admin | `10_build_and_release.md` |
| `docs/` | Cette documentation + `changelogs/` | — |
| `dist/`, `release/` | Artefacts générés — jamais édités, ignorés par git | `10` |

## 3. « Je veux RAJOUTER une fonctionnalité »

### 3.1 Ajouter des données (nouveau champ, nouvelle table)
1. `prisma/schema.prisma` → modifier le modèle.
2. `npx prisma migrate dev --name <nom>` → régénère le client.
3. Types dans `src/shared/ipc.ts` (row types) **avant** tout code consommateur.
4. Handler dans `src/main/ipc/dbhandlers.ts` (via `secureHandle`, bon niveau d'accès).
5. Canal dans `CHANNELS` + méthode dans `HubstoreApi` (`src/shared/ipc.ts`).
6. Pont dans `src/preload/preload.ts`.
7. Service → store → view côté renderer (voir `16_state_management.md`).
8. `npx tsc --noEmit` propre + test `npm run dev`.

### 3.2 Ajouter un nouvel écran / page
1. Vue dans `src/renderer/src/views/<domaine>/`.
2. Route/onglet déclaré dans `layout/MainView.tsx` + entrée nav dans `layout/Sidebar.tsx`.
3. Données via un store existant ou un nouveau store (pattern store → service → hubstore).

### 3.3 Ajouter un nouveau droit d'accès (ex. nouveau rôle)
1. `Role` dans `src/shared/ipc.ts`.
2. `ROLE_RANK` dans `src/main/security.ts` (hiérarchie).
3. Déclarer le niveau `access` du canal dans `secureHandle()`.
4. Documenter dans `17_user_flows.md` (matrice des accès).

## 4. « Je veux MODIFIER quelque chose »

| Objectif | Fichier(s) à toucher |
|---|---|
| Comportement d'un canal IPC / règle d'accès | `src/main/ipc/dbhandlers.ts` via `secureHandle` (`08`, `15`) |
| Login, mot de passe, session | `src/main/ipc/auth.ts` (`05`, `15`) |
| Champs visibles dans l'UI | `shared/ipc.ts` → preload → service → store → view (chaque maillon typé) |
| Couleurs / thème | `renderer/tailwind.config.cjs` + `theme.store.ts` (`16`) |
| Fenêtre (taille, titre, icône) | `src/main/index.ts` (`05`) |
| Base de données | `prisma/schema.prisma` + migration (`07`) |
| Build / packaging | `package.json` (bloc `build`) + `scripts/` (`10`) |

## 5. Règles d'or (à ne jamais violer)
1. **Aucun canal IPC sans passer par `secureHandle()`** avec le niveau le plus restrictif possible (`15_security.md`).
2. **Tout type IPC naît dans `src/shared/ipc.ts`**, jamais dupliqué ailleurs.
3. **Le hash bcrypt ne quitte jamais le main process** (select restreint Prisma).
4. **`npx tsc --noEmit` propre** avant de commit — le typage est une défense.
5. Ne pas toucher `dist/` ni `release/` à la main ; `rm -r dist` si doute (`12_troubleshooting.md`).

## 6. Où consigner ce que je fais
- **Décision technique** → section ADR dans `14_decisions.md` (date, contexte, décision, conséquences).
- **Changelog daté** → `docs/changelogs/JJ.MM.AAAA.md` (format : titre `# Changelog — <thème>`, sections `## <fichier>` avec « Problème / Résolution » — voir les fichiers existants comme modèle).
- **Nouvelle priorité produit** → `docs/13_roadmap.md`.
- **Arborescence modifiée** → mettre à jour `03_tree.md`.

## 7. Vérifications avant de committer
1. `npx tsc --noEmit` → 0 erreur.
2. `npm run dev` → login OK, création franchise → site → intervention OK, résolution OK.
3. Si schéma Prisma touché : migration jouée, `prisma generate` fait (automatique via postinstall).
4. Changelog du jour créé si le changement est visible par l'utilisateur.

## 8. En cas de blocage
→ `12_troubleshooting.md` en premier (la majorité des erreurs courantes y sont décodées).