# 06 — Backend (logique métier & handlers IPC)

Le « backend » de HubStore vit dans le main process Electron (`src/main/`). Il n'y a pas
de serveur séparé : la logique métier est exécutée dans les handlers IPC, qui accèdent
aux données via Prisma.

## Handlers disponibles (noms dans `src/shared/ipc.ts`, implémentation dans `src/main/ipc/`)

| Canal | Accès | Fichier | Rôle |
|---|---|---|---|
| `auth:login` | public | `auth.ts` | Authentification bcrypt, ouvre la session |
| `auth:logout` | public | `auth.ts` | Ferme la session |
| `auth:session` | public | `auth.ts` | Renvoie la session courante (ou erreur) |
| `user:getAll` | ADMIN | `dbhandlers.ts` | Liste des comptes (sans hash) |
| `user:create` | ADMIN | `dbhandlers.ts` | Création de compte (hash bcrypt 10 rounds) |
| `user:delete` | ADMIN | `dbhandlers.ts` | Suppression ; blocage si dernier ADMIN |
| `franchise:getAll` | session | `dbhandlers.ts` | Franchises (avec sites inclus) |
| `franchise:create` | session | `dbhandlers.ts` | Création franchise |
| `franchise:delete` | ADMIN | `dbhandlers.ts` | Suppression en cascade franchise → sites → interventions (`$transaction`) |
| `site:getAll` | session | `dbhandlers.ts` | Sites (avec franchise incluse) |
| `site:create` | session | `dbhandlers.ts` | Création site |
| `site:delete` | ADMIN | `dbhandlers.ts` | Suppression en cascade site → interventions |
| `intervention:getAll` | session | `dbhandlers.ts` | Interventions triées par date desc |
| `intervention:create` | session | `dbhandlers.ts` | Création + numérotation atomique |
| `intervention:update` | session | `dbhandlers.ts` | Mise à jour / résolution |
| `intervention:delete` | ADMIN | `dbhandlers.ts` | Suppression simple |
| `doc:list` / `doc:add` / `doc:get` / `doc:delete` | session | `docs.ts` | Métadonnées PDF + binaires hors base (`userData/docs/doc-{id}.pdf`) |
| `attachment:list` / `attachment:add` / `attachment:get` / `attachment:delete` | session | `attachments.ts` | Pièces jointes jpeg/png (magic bytes, 10 Mo max, hors base) |
| `park:list` / `park:create` / `park:update` / `park:delete` | session | `park.ts` | Appareils du parc informatique (⚠️ `park:update` enveloppe `{ id, data }`) |

## Logique métier notables

### Numérotation des tickets (`intervention:create`)
Le `ticketNumber` est incrémental **par franchise**. La lecture du dernier numéro et la
création sont dans un `$transaction` Prisma pour éviter qu'une création concurrente
n'obtienne le même numéro.

### Gestion des utilisateurs
- Mot de passe haché avec `bcryptjs` (10 rounds) avant stockage.
- Suppression impossible du dernier ADMIN (verrou « pas de trou dans la sécurité »).
- ⚠️ **Changé le 15.12.2026** : `user:*` est réservé ADMIN. Les USER ordinaires n'ont
  plus accès à la gestion des comptes (auparavant : tout utilisateur connecté y avait accès).

### Authentification
- Session = objet `SessionUser { id, username, role }` en mémoire dans le main process.
- La session n'est **pas persistée** : elle est perdue à la fermeture de l'app.
- Le hash bcrypt n'est jamais transmis au renderer (select restreint côté Prisma).

## Dead code
Les anciens fichiers `src/main/auth.ts` et `src/main/ipc/franchise.ts` (jamais
importés) ont été supprimés le 15.12.2026. Les canaux franchise sont portés par
`ipc/dbhandlers.ts`.