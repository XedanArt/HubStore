import { app } from "electron"
import fs from "node:fs/promises"
import path from "node:path"
import { getPrisma } from "../database.js"
import { secureHandle, clientError } from "../security.js"
import { recordLog, formatFileSize } from "./logs.js"
import { CHANNELS, type AddAttachmentPayload } from "../../shared/ipc.js"

// ========================
// STOCKAGE DES PIÈCES JOINTES
// ========================
//
// Même principe que pour les documents PDF :
//   - métadonnées -> table SQLite `Attachment` (Prisma)
//   - fichiers     -> {userData}/attachments/intervention-{id}/att-{id}.{ext}
//
// Le nom sur disque est dérivé de l'id (aucun nom utilisateur sur le
// disque : pas d'injection de chemin possible). Seuls jpeg/png sont
// acceptés, vérifiés par signature binaire (magic bytes).

const MAX_ATTACHMENT_SIZE = 10 * 1024 * 1024 // 10 Mo

function attachmentsRoot(): string {
  return path.join(app.getPath("userData"), "attachments")
}

function attachmentDir(interventionId: number): string {
  return path.join(attachmentsRoot(), `intervention-${interventionId}`)
}

function attachmentPath(interventionId: number, attachmentId: number, mime: string): string {
  const ext = mime === "image/png" ? "png" : "jpg"
  // Le nom de fichier est dérivé de l'id de la pièce jointe (pas de celui de
  // l'intervention) : plusieurs pièces jointes peuvent coexister pour une
  // même intervention sans s'écraser.
  return path.join(attachmentDir(interventionId), `att-${attachmentId}.${ext}`)
}

function fail(error: unknown): { success: false; error: string } {
  return { success: false, error: clientError(error) }
}

function ok<T>(data: T): { success: true; data: T } {
  return { success: true, data }
}

/** Vrai si le buffer commence par la signature JPEG « FF D8 FF ». */
function isJpeg(buffer: ArrayBuffer): boolean {
  const head = new Uint8Array(buffer, 0, Math.min(3, buffer.byteLength))
  return head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff
}

/** Vrai si le buffer commence par la signature PNG « 89 50 4E 47 ». */
function isPng(buffer: ArrayBuffer): boolean {
  const head = new Uint8Array(buffer, 0, Math.min(4, buffer.byteLength))
  return head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47
}

/** Buffer Node -> ArrayBuffer (transfer propre par structured clone de l'IPC). */
function toArrayBuffer(buf: Buffer): ArrayBuffer {
  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer
}

/**
 * Supprime les fichiers de pièces jointes d'un ensemble d'interventions
 * (best effort). À appeler APRÈS la suppression des lignes en base :
 * la cascade Prisma retire les métadonnées, cette fonction retire le
 * contenu disque pour éviter les fichiers orphelins.
 */
export async function deleteAttachmentFilesForInterventions(interventionIds: number[]): Promise<void> {
  if (interventionIds.length === 0) return

  try {
    const attachments = await getPrisma().attachment.findMany({
      where: { interventionId: { in: interventionIds } },
      select: { id: true, mime: true, interventionId: true },
    })

    await Promise.all(
      attachments.map(att =>
        fs.rm(attachmentPath(att.interventionId, att.id, att.mime), { force: true }).catch(() => {})
      )
    )

    // Retire les dossiers d'interventions devenus vides.
    for (const interventionId of new Set(attachments.map(a => a.interventionId))) {
      await fs.rmdir(attachmentDir(interventionId)).catch(() => {})
    }
  } catch {
    // Best effort : un fichier orphelin n'a pas de conséquence fonctionnelle.
  }
}

// ========================
// HANDLERS
// ========================

export function registerAttachmentHandlers() {
  // Liste des pièces jointes d'une intervention (métadonnées uniquement).
  secureHandle(CHANNELS.ATTACHMENT_LIST, "session", async (_event, interventionId: number) => {
    try {
      if (!Number.isInteger(interventionId) || interventionId <= 0) {
        return fail("Identifiant d'intervention invalide")
      }

      const attachments = await getPrisma().attachment.findMany({
        where: { interventionId },
        select: {
          id: true,
          mime: true,
          size: true,
          createdAt: true,
          interventionId: true,
        },
        orderBy: { createdAt: "asc" },
      })

      return ok(attachments)
    } catch (error) {
      return fail(error)
    }
  })

  // Ajout d'une pièce jointe (jpeg/png uniquement).
  secureHandle(CHANNELS.ATTACHMENT_ADD, "session", async (_event, payload: AddAttachmentPayload) => {
    try {
      const interventionId = payload?.interventionId
      const mime = payload?.mime
      const originalName =
        typeof payload?.originalName === "string"
          ? payload.originalName.replace(/[\\/]/g, "_").slice(0, 200)
          : ""
      const content = payload?.content

      if (!Number.isInteger(interventionId) || interventionId <= 0) {
        return fail("Identifiant d'intervention invalide")
      }

      if (mime !== "image/jpeg" && mime !== "image/png") {
        return fail("Seuls les formats JPEG et PNG sont acceptés")
      }

      if (!(content instanceof ArrayBuffer) || content.byteLength === 0) {
        return fail("Fichier vide ou invalide")
      }

      if (content.byteLength > MAX_ATTACHMENT_SIZE) {
        return fail("Fichier trop volumineux (10 Mo maximum)")
      }

      // Contrôle de la signature binaire : le mime annoncé doit correspondre
      // au contenu réel (pas seulement à l'extension du fichier).
      const signatureOk = mime === "image/png" ? isPng(content) : isJpeg(content)

      if (!signatureOk) {
        return fail("Le contenu du fichier ne correspond pas au format annoncé")
      }

      // L'intervention doit exister (la cascade s'occupe du reste).
      const intervention = await getPrisma().intervention.findUnique({
        where: { id: interventionId },
        select: { id: true, ticketCode: true },
      })

      if (!intervention) {
        return fail("Intervention introuvable")
      }

      // 1. Métadonnées d'abord : l'id généré sert de nom de fichier sur disque.
      const attachment = await getPrisma().attachment.create({
        data: {
          interventionId,
          mime,
          size: content.byteLength,
        },
        select: { id: true, mime: true, size: true, createdAt: true, interventionId: true },
      })

      // 2. Écriture du binaire. Si elle échoue, on retire la métadonnée
      //    orpheline pour rester cohérent.
      try {
        await fs.mkdir(attachmentDir(interventionId), { recursive: true })
        await fs.writeFile(attachmentPath(interventionId, attachment.id, mime), Buffer.from(content))
      } catch (error) {
        await getPrisma().attachment.delete({ where: { id: attachment.id } }).catch(() => {})
        return fail(error)
      }

      recordLog(
        "PIECE",
        "CREATE",
        `Pièce jointe ajoutée à l'intervention ${intervention?.ticketCode ?? "?"} (${mime === "image/png" ? "PNG" : "JPEG"}, ${formatFileSize(attachment.size)}, fichier ${originalName || "sans nom"})`
      )

      return ok(attachment)
    } catch (error) {
      return fail(error)
    }
  })

  // Lecture du contenu binaire d'une pièce jointe (pour l'affichage).
  secureHandle(CHANNELS.ATTACHMENT_GET, "session", async (_event, id: number) => {
    try {
      if (!Number.isInteger(id) || id <= 0) {
        return fail("Identifiant de pièce jointe invalide")
      }

      const attachment = await getPrisma().attachment.findUnique({
        where: { id },
        select: { id: true, mime: true, interventionId: true },
      })

      if (!attachment) {
        return fail("Pièce jointe introuvable")
      }

      const buffer = await fs.readFile(attachmentPath(attachment.interventionId, attachment.id, attachment.mime))
      return ok(toArrayBuffer(buffer))
    } catch (error) {
      return fail(error)
    }
  })

  // Suppression d'une pièce jointe : métadonnées puis fichier disque.
  secureHandle(CHANNELS.ATTACHMENT_DELETE, "session", async (_event, id: number) => {
    try {
      if (!Number.isInteger(id) || id <= 0) {
        return fail("Identifiant de pièce jointe invalide")
      }

      const attachment = await getPrisma().attachment.findUnique({
        where: { id },
        select: { id: true, mime: true, interventionId: true },
      })

      if (!attachment) {
        return fail("Pièce jointe introuvable")
      }

      await getPrisma().attachment.delete({ where: { id } })
      await fs.rm(attachmentPath(attachment.interventionId, attachment.id, attachment.mime), { force: true }).catch(() => {})

      recordLog("PIECE", "DELETE", `Pièce jointe supprimée de l'intervention #${attachment.interventionId} (${attachment.mime === "image/png" ? "PNG" : "JPEG"})`)

      return ok(null)
    } catch (error) {
      return fail(error)
    }
  })
}