# 07 — Base de données (SQLite + Prisma)

## Choix
- **SQLite** via Prisma (`provider = "sqlite"`), fichier local : `prisma/dev.db`.
- Connectée via la variable d'environnement `DATABASE_URL` (définie par les scripts
  de build/dev — voir `09_config.md`).
- En production (packaged), le fichier est copié dans les `extraResources` de
  electron-builder (voir `10_build_and_release.md`).

## Schéma (`prisma/schema.prisma`)

- `Franchise` : id, name, code, `sites[]`
- `Site` : id, name, phone?, description?, `franchiseId` → Franchise (`onDelete: Cascade`)
- `Intervention` : id, ticketNumber, ticketCode, title, description?, date, resolvedAt?,
  `siteId` → Site (`onDelete: Cascade`), `createdById?` → User (`onDelete: SetNull`)
- `User` : id, username (`@unique`), password (hash bcrypt), role (défaut `"USER"`), createdAt
- `Document` : id, title, originalName, size (octets), createdAt — métadonnées des documents
  PDF. **Le fichier binaire n'est pas en base** : il est écrit sur disque dans
  `userData/docs/doc-{id}.pdf` (voir `src/main/ipc/docs.ts`). Migration
  `add_document` (15.12.2026).
- `Attachment` : id, mime (`image/jpeg`/`image/png`), size (octets), createdAt,
  `interventionId` → Intervention (`onDelete: Cascade`) — métadonnées des pièces jointes
  d'interventions. **Le binaire n'est pas en base** : fichier
  `userData/attachments/intervention-{interventionId}/att-{attachmentId}.{ext}`
  (voir `src/main/ipc/attachments.ts`). Migration
  `add_attachment_park_device` (16.12.2026).
- `ParkConfig` : id, name, createdAt, updatedAt,
  `franchiseId` → Franchise (`onDelete: Cascade`) — une
  configuration de parc **nommée** (vue « Parcs informatiques »). Une franchise peut en
  posséder plusieurs. Migration `add_park_config` (16.12.2026).
- `ParkDevice` : id, type, label, brand?, model?, serialNumber?, notes?, x, y, createdAt,
  `configId` → ParkConfig (`onDelete: Cascade`) — un appareil positionné sur le « plan de
  travail » d'une configuration. Migration `add_attachment_park_device` (16.12.2026),
  rattaché à la config via migration `add_park_config` (16.12.2026).

### Relations
- `Document` n'a aucune relation : entité autonome (pas de clé étrangère).
- `Franchise 1—N Site` : `onDelete: Cascade` — supprimer une franchise supprime ses sites
  (et donc, en cascade, leurs interventions).
- `Site 1—N Intervention` : `onDelete: Cascade`.
- `Intervention 1—N Attachment` : `onDelete: Cascade` — supprimer une intervention retire ses
  pièces jointes ; le nettoyage du disque est best-effort côté main
  (`deleteAttachmentFilesForInterventions`).
- `Franchise 1—N ParkConfig` : `onDelete: Cascade` — supprimer une franchise vide ses
  configurations de parc (et donc, en cascade, leurs appareils).
- `ParkConfig 1—N ParkDevice` : `onDelete: Cascade` — supprimer une configuration retire
  ses appareils.
- `User 1—N Intervention` (créateur) : `onDelete: SetNull` — la suppression d'un compte
  conserve l'intervention mais détache le créateur.
- `role` est une simple chaîne côté schéma (pas d'enum Prisma) — la contrainte ROLE est
  appliquée côté application via le RBAC du main process (voir `15_security.md`).

## Commandes
- `npx prisma studio` : exploration visuelle de la base.
- `npx prisma migrate dev --name <nom>` : nouvelle migration (dev).
- `npm run create-admin` : `scripts/createAdmin.mjs` — crée/corrige un compte ADMIN.
- `scripts/seed.ts` : seed de données de démonstration.
- `postinstall` : `prisma generate` — le client est régénéré à chaque `npm install`.

## Points d'attention
- La base SQLite est verrouillée si deux instances tournent : le verrou d'instance unique
  d'Electron (voir `05_main_process.md`) règle ce cas.
- Les `DateTime` Prisma traversent l'IPC (structured clone) et arrivent côté renderer
  typés `string` (voir contrat dans `src/shared/ipc.ts`).
- Ne jamais exposer le champ `password` : tous les handlers métier utilisent un `select`
  restreint côté Prisma.