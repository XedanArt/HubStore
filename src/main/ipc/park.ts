import { getPrisma } from "../database.js"
import { secureHandle, clientError } from "../security.js"
import {
  CHANNELS,
  type CreateParkDevicePayload,
  type UpdateParkDevicePayload,
} from "../../shared/ipc.js"

/** Enveloppe de mise à jour : un seul argument traversant l'IPC (safeInvoke). */
type ParkUpdatePayload = { id: number; data: UpdateParkDevicePayload }

// ========================
// PARC INFORMATIQUE
// ========================
//
// Schéma « plan de travail » par franchise : chaque appareil est une
// ligne SQLite (position x/y + description). Tout utilisateur connecté
// peut consulter / compléter le parc (niveau "session", comme la
// documentation). La suppression d'une franchise supprime son parc en
// cascade (onDelete: Cascade côté schéma + transaction explicite).

function fail(error: unknown): { success: false; error: string } {
  return { success: false, error: clientError(error) }
}

function ok<T>(data: T): { success: true; data: T } {
  return { success: true, data }
}

function cleanString(value: unknown, maxLength: number): string {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : ""
}

/** Nettoie un payload de description d'appareil avant insertion. */
function sanitizeCreate(payload: CreateParkDevicePayload): {
  franchiseId: number
  type: string
  label: string
  brand: string | null
  model: string | null
  serialNumber: string | null
  notes: string | null
  x: number
  y: number
} | null {
  if (!payload || typeof payload !== "object") return null

  const franchiseId = payload.franchiseId
  const type = cleanString(payload.type, 100)
  const label = cleanString(payload.label, 200)

  if (!Number.isInteger(franchiseId) || franchiseId <= 0) return null
  if (!type) return null
  if (!label) return null

  const optional = (value: unknown, maxLength: number): string | null => {
    const cleaned = cleanString(value, maxLength)
    return cleaned || null
  }

  const coord = (value: unknown): number =>
    typeof value === "number" && Number.isFinite(value) ? Math.round(value) : 0

  return {
    franchiseId,
    type,
    label,
    brand: optional(payload.brand, 200),
    model: optional(payload.model, 200),
    serialNumber: optional(payload.serialNumber, 200),
    notes: optional(payload.notes, 2000),
    x: coord(payload.x),
    y: coord(payload.y),
  }
}

/** Nettoyage d'un payload de mise à jour partielle. Retourne null si rien d'utilisable. */
function sanitizeUpdate(payload: UpdateParkDevicePayload): UpdateParkDevicePayload | null {
  if (!payload || typeof payload !== "object") return null

  const data: UpdateParkDevicePayload = {}
  const textFields = ["type", "label", "brand", "model", "serialNumber", "notes"] as const
  const maxLen: Record<string, number> = {
    type: 100,
    label: 200,
    brand: 200,
    model: 200,
    serialNumber: 200,
    notes: 2000,
  }

  for (const field of textFields) {
    if (field in payload) {
      const value = cleanString(payload[field], maxLen[field])
      ;(data as Record<string, unknown>)[field] = value || null
    }
  }

  const coord = (value: unknown): number | null =>
    typeof value === "number" && Number.isFinite(value) ? Math.round(value) : null

  if ("x" in payload) data.x = coord(payload.x) ?? 0
  if ("y" in payload) data.y = coord(payload.y) ?? 0

  return Object.keys(data).length > 0 ? data : null
}

export function registerParkHandlers() {
  // Liste des appareils d'une franchise.
  secureHandle(CHANNELS.PARK_LIST, "session", async (_event, franchiseId: number) => {
    try {
      if (!Number.isInteger(franchiseId) || franchiseId <= 0) {
        return fail("Identifiant de franchise invalide")
      }

      const devices = await getPrisma().parkDevice.findMany({
        where: { franchiseId },
        orderBy: { id: "asc" },
      })

      return ok(devices)
    } catch (error) {
      return fail(error)
    }
  })

  // Ajout d'un appareil au parc d'une franchise.
  secureHandle(CHANNELS.PARK_CREATE, "session", async (_event, payload: CreateParkDevicePayload) => {
    try {
      const data = sanitizeCreate(payload)

      if (!data) {
        return fail("Données d'appareil invalides (franchise, type et libellé requis)")
      }

      // La franchise doit exister (la cascade s'occupe de la suppression).
      const franchise = await getPrisma().franchise.findUnique({
        where: { id: data.franchiseId },
        select: { id: true },
      })

      if (!franchise) {
        return fail("Franchise introuvable")
      }

      const device = await getPrisma().parkDevice.create({ data })
      return ok(device)
    } catch (error) {
      return fail(error)
    }
  })

  // Mise à jour partielle (position après glisser-déposer, description…).
  secureHandle(CHANNELS.PARK_UPDATE, "session", async (_event, { id, data: payload }: ParkUpdatePayload) => {
    try {
      if (!Number.isInteger(id) || id <= 0) {
        return fail("Identifiant d'appareil invalide")
      }

      const data = sanitizeUpdate(payload)

      if (!data) {
        return fail("Aucune donnée à mettre à jour")
      }

      const device = await getPrisma().parkDevice.update({
        where: { id },
        data,
      })

      return ok(device)
    } catch (error) {
      return fail(error)
    }
  })

  // Suppression d'un appareil.
  secureHandle(CHANNELS.PARK_DELETE, "session", async (_event, id: number) => {
    try {
      if (!Number.isInteger(id) || id <= 0) {
        return fail("Identifiant d'appareil invalide")
      }

      const device = await getPrisma().parkDevice.findUnique({
        where: { id },
        select: { id: true },
      })

      if (!device) {
        return fail("Appareil introuvable")
      }

      await getPrisma().parkDevice.delete({ where: { id } })
      return ok(null)
    } catch (error) {
      return fail(error)
    }
  })
}