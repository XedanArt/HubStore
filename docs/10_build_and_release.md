# 10 — Build & Release

## Pipeline de build

### Dev (`npm run dev`)
`npm-run-all` orchestre : build initial du renderer (Vite) → watches parallèles esbuild
(main, ipc, preload) → Vite dev server (port 5173) → `wait-on dist/main.js` puis
`electron dist/main.js`.

### Scripts esbuild (`scripts/build-main.mjs`, `build-ipc.mjs`, `build-preload.mjs`)
Compilent TypeScript → `dist/*.js` (ESM, avec sourcemaps). Option `--watch` pour le dev.
Le preload est bundlé en **CJS/sandboxé** (contrainte Electron : un preload sandboxé doit
être en CommonJS).

### `npm run build`
Enchaîne : `build:renderer` (Vite → `dist/renderer/`) → `build:main` → `build:preload`
→ `build:ipc`.

## Electron Builder (`electron-builder@26`, section `build` de package.json)
- `appId: com.hubstore.app`, sortie dans `release/`.
- `files` : `dist/**/*`, `node_modules/**/*`, `package.json`.
- `asar: true` + `asarUnpack` pour `**/.prisma/**` et `**/@prisma/engines/**`
  (le moteur Prisma ne peut pas s'exécuter depuis l'archive asar).
- `extraResources` : copie `prisma/dev.db` → ressource `dev.db` à côté de l'exécutable.
- `win` : cible Windows (voir la suite du fichier package.json pour les détails).

## Lancement de la release
1. `npm run build` (artefacts propres dans `dist/`).
2. `npx electron-builder` (ou script dédié si ajouté — voir `11_dev_commands.md`).
3. Vérifier dans `release/`.

## Points d'attention
- La DB embarquée en prod est `prisma/dev.db` via extraResources : le code doit pointer
  vers la copie ressource quand `app.isPackaged` (sinon l'app prod écrit dans un fichier
  fantôme). À vérifier lors du premier test packagé.
- Ne pas committer `dist/` ni `release/` (déjà ignorés — voir `.gitignore`).
- Après tout changement de schéma Prisma : `prisma migrate dev` **et** régénération du
  client (`prisma generate`, automatique via postinstall).