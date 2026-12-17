import { getPrisma } from "../database.js"
import { secureHandle, getSession, clientError } from "../security.js"
import {
  CHANNELS,
  type LogCategory,
  type LogFilters,
} from "../../shared/ipc.js"

// ========================
// JOURNAL D'ACTIVITÉ (LOGS SYSTÈME)
// ========================
//
// Écriture fire-and-forget : un échec d'insertion ne doit JAMAIS empêcher
// l'action métier de réussir (aucun throw vers les handlers). Lecture
// réservée aux ADMIN (secureHandle "ADMIN"), avec filtres catégorie +
// recherche texte et pagination.

/** Formate une taille en octets pour les messages de journal (Ko / Mo). */
export function formatFileSize(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1).replace(".", ",")} Mo`
  }
  if (bytes >= 1024) {
    return `${Math.round(bytes / 1024)} Ko`
  }
  return `${bytes} o`
}

/** Catégories de logs exposées à l'UI (filtres). */
export const LOG_CATEGORIES: LogCategory[] = [
  "AUTH",
  "USER",
  "ENTREE",
  "PARC",
  "DOC",
  "PIECE",
]

/**
 * Enregistre un log sans jamais bloquer ni faire échouer l'action métier.
 * `actor` par défaut : utilisateur de la session courante, sinon « anonyme ».
 */
export function recordLog(
  category: LogCategory,
  action: string,
  message: string,
  actor?: string
): void {
  const username = (actor ?? getSession()?.username ?? "anonyme").slice(0, 100)
  void getPrisma()
    .log.create({
      data: {
        category,
        action: action.slice(0, 100),
        message: message.slice(0, 2000),
        username,
      },
    })
    .catch(() => {
      // Best effort : le journal ne doit jamais casser l'application.
    })
}

function fail(error: unknown): { success: false; error: string } {
  return { success: false, error: clientError(error) }
}

function ok<T>(data: T): { success: true; data: T } {
  return { success: true, data }
}

export function registerLogHandlers() {
  // Lecture du journal (ADMIN uniquement).
  secureHandle(CHANNELS.LOG_LIST, "ADMIN", async (_event, payload?: LogFilters) => {
    try {
      const where = {} as Record<string, unknown>

      if (payload?.category) {
        where.category = payload.category
      }

      const search = typeof payload?.search === "string" ? payload.search.trim().slice(0, 200) : ""
      if (search) {
        where.OR = [
          { message: { contains: search } },
          { username: { contains: search } },
          { action: { contains: search } },
        ]
      }

      const take = Number.isInteger(payload?.take) && (payload?.take as number) > 0
        ? Math.min(payload?.take as number, 200)
        : 50
      const skip = Number.isInteger(payload?.skip) && (payload?.skip as number) > 0
        ? (payload?.skip as number)
        : 0

      const [total, logs] = await Promise.all([
        getPrisma().log.count({ where }),
        getPrisma().log.findMany({
          where,
          orderBy: [{ createdAt: "desc" }, { id: "desc" }],
          take,
          skip,
          select: {
            id: true,
            createdAt: true,
            category: true,
            action: true,
            message: true,
            username: true,
          },
        }),
      ])

      return ok({ logs, total })
    } catch (error) {
      return fail(error)
    }
  })
}