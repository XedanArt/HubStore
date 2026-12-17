import { app } from "electron"
import fs from "node:fs/promises"
import path from "node:path"
import { getPrisma } from "../database.js"
import { secureHandle, clientError } from "../security.js"
import { recordLog, formatFileSize } from "./logs.js"
import { CHANNELS, type AddDocumentPayload } from "../../shared/ipc.js"

// ========================
// STOCKAGE DES PDF
// ========================
//
// Les binaires vivent hors base de données :
//   - métadonnées  -> table SQLite `Document` (Prisma)
//   - fichiers      -> {userData}/docs/doc-{id}.pdf
//
// Le nom sur disque est dérivé de l'id (pas de nom utilisateur sur le
// disque : pas d'injection de chemin possible). Le nom original est
// conservé en base, à titre informatif uniquement.

const MAX_DOC_SIZE = 25 * 1024 * 1024 // 25 Mo

function docsDir(): string {
  return path.join(app.getPath("userData"), "docs")
}

async function ensureDocsDir(): Promise<void> {
  await fs.mkdir(docsDir(), { recursive: true })
}

function docPath(id: number): string {
  return path.join(docsDir(), `doc-${id}.pdf`)
}

function fail(error: unknown): { success: false; error: string } {
  return { success: false, error: clientError(error) }
}

function ok<T>(data: T): { success: true; data: T } {
  return { success: true, data }
}

/** Vrai si le buffer commence par la signature PDF « %PDF ». */
function isPdf(buffer: ArrayBuffer): boolean {
  const head = new Uint8Array(buffer, 0, Math.min(4, buffer.byteLength))
  return head[0] === 0x25 && head[1] === 0x50 && head[2] === 0x44 && head[3] === 0x46
}

/** Buffer Node -> ArrayBuffer (transfer propre par structured clone de l'IPC). */
function toArrayBuffer(buf: Buffer): ArrayBuffer {
  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer
}

// ========================
// HANDLERS
// ========================

export function registerDocsHandlers() {
  // Liste des documents (métadonnées uniquement — aucun binaire transporté).
  secureHandle(CHANNELS.DOC_LIST, "session", async () => {
    try {
      const documents = await getPrisma().document.findMany({
        select: {
          id: true,
          title: true,
          originalName: true,
          size: true,
          createdAt: true,
        },
        orderBy: { createdAt: "desc" },
      })
      return ok(documents)
    } catch (error) {
      return fail(error)
    }
  })

  // Ajout d'une documentation PDF.
  secureHandle(CHANNELS.DOC_ADD, "session", async (_event, payload: AddDocumentPayload) => {
    try {
      const title = typeof payload?.title === "string" ? payload.title.trim() : ""
      const originalName =
        typeof payload?.originalName === "string"
          ? payload.originalName.replace(/[\\/]/g, "_").slice(0, 200)
          : ""
      const content = payload?.content

      if (!title) {
        return fail("Titre manquant")
      }

      if (!(content instanceof ArrayBuffer) || content.byteLength === 0) {
        return fail("Fichier vide ou invalide")
      }

      if (content.byteLength > MAX_DOC_SIZE) {
        return fail("Fichier trop volumineux (25 Mo maximum)")
      }

      if (!isPdf(content)) {
        return fail("Seuls les fichiers PDF sont acceptés")
      }

      // 1. Métadonnées d'abord : l'id généré sert de nom de fichier sur disque.
      const document = await getPrisma().document.create({
        data: {
          title,
          originalName,
          size: content.byteLength,
        },
        select: { id: true, title: true, originalName: true, size: true, createdAt: true },
      })

      // 2. Écriture du binaire. Si elle échoue, on retire la métadonnée
      //    orpheline pour rester cohérent.
      try {
        await ensureDocsDir()
        await fs.writeFile(docPath(document.id), Buffer.from(content))
      } catch (error) {
        await getPrisma().document.delete({ where: { id: document.id } }).catch(() => {})
        return fail(error)
      }

      recordLog("DOC", "CREATE", `Documentation « ${document.title} » ajoutée (${formatFileSize(document.size)}, fichier ${document.originalName || "sans nom"})`)

      return ok(document)
    } catch (error) {
      return fail(error)
    }
  })

  // Lecture du contenu binaire d'un document (pour la visionneuse).
  secureHandle(CHANNELS.DOC_GET, "session", async (_event, id: number) => {
    try {
      const document = await getPrisma().document.findUnique({
        where: { id },
        select: { id: true },
      })

      if (!document) {
        return fail("Document introuvable")
      }

      const buffer = await fs.readFile(docPath(id))
      return ok(toArrayBuffer(buffer))
    } catch (error) {
      return fail(error)
    }
  })

  // Suppression d'une documentation : métadonnées puis fichier disque.
  secureHandle(CHANNELS.DOC_DELETE, "session", async (_event, id: number) => {
    try {
      if (!Number.isInteger(id) || id <= 0) {
        return fail("Identifiant de document invalide")
      }

      const document = await getPrisma().document.findUnique({
        where: { id },
        select: { id: true, title: true },
      })

      if (!document) {
        return fail("Document introuvable")
      }

      // 1. Métadonnées d'abord : si la ligne disparaît, le document est
      //    supprimé du point de vue de l'application.
      await getPrisma().document.delete({ where: { id } })

      // 2. Fichier disque ensuite (best effort : un fichier orphelin est
      //    sans conséquence fonctionnelle).
      await fs.rm(docPath(id), { force: true }).catch(() => {})

      recordLog("DOC", "DELETE", `Documentation « ${document.title} » supprimée`)

      return ok(null)
    } catch (error) {
      return fail(error)
    }
  })
}