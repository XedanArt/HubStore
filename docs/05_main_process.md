# 05 — Main Process (Electron)

Le main process est le processus Node.js d'Electron (`src/main/`). Il possède la base de
données, la session utilisateur et les handlers IPC. C'est ici que vit toute la logique
de confiance (trust) de l'application.

## Fichiers
- `index.ts` : bootstrap de l'application.
  - `requestSingleInstanceLock()` : verrou d'instance unique (évite deux processus sur le
    même fichier SQLite).
  - `createWindow()` : BrowserWindow 1200×800 (min 900×600), `webPreferences` durcis :
    `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`,
    `webSecurity: true`, `devTools: !app.isPackaged`.
  - `setWindowOpenHandler` : toute tentative d'ouverture de nouvelle fenêtre est refusée ;
    les URL http(s) sont ouvertes dans le navigateur système (`shell.openExternal`).
  - `will-navigate` : la fenêtre ne peut pas naviguer vers du contenu distant.
- `security.ts` : cœur de la sécurité IPC (voir `15_security.md`).
  - Session en mémoire (`getSession` / `setSession`), jamais exposée brute au renderer.
  - `secureHandle(channel, access, handler)` : wrapper obligatoire pour TOUS les canaux.
  - Validation du senderFrame (`file://` ou `http://localhost:5173` en dev).
- `database.ts` : singleton du client Prisma (`getPrisma()`), `initDatabase()`.
- `ipc/auth.ts` : canaux `auth:login`, `auth:logout`, `auth:session`.
  - Login : `select` restreint (le hash bcrypt ne quitte jamais le main process),
    comparaison via `bcrypt.compare`, message d'erreur générique identique
    (« Identifiants incorrects ») pour utilisateur inexistant et mauvais mot de passe.
- `ipc/dbhandlers.ts` : canaux `user:*`, `franchise:*`, `site:*`, `intervention:*`.
- `auth.ts` : ⚠️ **dead code** — jamais importé. Candidate à la suppression.
- `ipc/franchise.ts` : ⚠️ **dead code** — jamais importé (les canaux franchise sont
  désormais dans `dbhandlers.ts`). Candidate à la suppression.

## Flux de démarrage
`app.requestSingleInstanceLock()` → `app.whenReady()` → `bootstrap()` :
`initDatabase()` → `registerDbHandlers()` → `registerAuthHandlers()` → `createWindow()`
→ chargement de `dist/renderer/index.html`.

## Règles à respecter
1. Tout nouveau canal IPC passe par `secureHandle()` avec son niveau d'accès
   (`"public" | "session" | "ADMIN"`). Jamais d'`ipcMain.handle` brut.
2. Aucune donnée sensible (hash, session brute) ne sort du main process.
3. Les erreurs détaillées vont à `console.error` ; le renderer ne reçoit un détail
   qu'en dev (`app.isPackaged === false`), « Erreur interne » en production.