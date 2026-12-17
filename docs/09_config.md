# 09 — Configuration

## Fichiers de configuration

### `tsconfig.json` (racine)
- `strict: true`, `noEmit: true` (la compilation réelle est faite par esbuild/Vite ;
  `tsc` sert à la vérification de types : `npx tsc --noEmit`).
- `moduleResolution: "bundler"`, `jsx: "react-jsx"`, `target: ES2020`.
- `ignoreDeprecations: "6.0"` : conserve `baseUrl` + `paths` (alias `@/*` →
  `src/renderer/*`) sous TypeScript 6.
- `include` : `src` + `src/renderer/global.d.ts`.

### `src/renderer/vite.config.ts`
- `base: "./"` → chemins relatifs, indispensable en `file://` en production.
- Alias `@/` → `src/renderer/src`.
- Port 5173, `strictPort: true` (le main process fait confiance à cette origine en dev).
- Build → `dist/renderer/`, `emptyOutDir: false` (ne pas écraser les artefacts main/preload).

### `src/renderer/tailwind.config.cjs` + `postcss.config.cjs`
TailwindCSS 4 branché via PostCSS (`@tailwindcss/postcss`).
⚠️ Tailwind v4 n'auto-charge pas la config JS : `src/renderer/index.css` contient
`@config "./tailwind.config.cjs";` — sans cette directive, les couleurs custom
(`bg-surface-base`, `text-text-secondary`, `shadow-glow`, …) ne sont pas générées.

### `package.json`
- `"type": "module"`, `main: dist/main.js` (point d'entrée Electron).
- Section `"build"` : config electron-builder (voir `10_build_and_release.md`).
- `postinstall: prisma generate`.
- Scripts : voir `11_dev_commands.md`.

### Variables d'environnement
- `DATABASE_URL` : URL SQLite de la base (`file:./dev.db` relatif à `prisma/`).
  Injectée par les scripts de build/dev (cross-env) — ne pas la committer en dur ailleurs.

## Conventions
- Les chemins d'import dans le main/preload sont en `.js` (ESM compilé) alors que les
  fichiers sources sont en `.ts` — c'est voulu (moduleResolution bundler + esbuild).
- Ne pas modifier `ignoreDeprecations` sans comprendre son rôle (cf. plus haut).
- Toute modification de `vite.config.ts` touchant le port ou la base doit être répercutée
  dans `TRUSTED_DEV_ORIGINS` (`src/main/security.ts`).