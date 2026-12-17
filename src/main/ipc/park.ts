import { getPrisma } from "../database.js"
import { secureHandle, clientError } from "../security.js"
import { recordLog } from "./logs.js"
import {
  CHANNELS,
  type CreateParkConfigPayload,
  type CreateParkDevicePayload,
  type UpdateParkConfigPayload,
  type UpdateParkDevicePayload,
} from "../../shared/ipc.js"

/** Enveloppe de mise à jour : un seul argument traversant l'IPC (safeInvoke). */
type ParkUpdatePayload = { id: number; data: UpdateParkDevicePayload }

/** Enveloppe de mise à jour d'une configuration (renommage). */
type ParkConfigUpdatePayload = { id: number; data: UpdateParkConfigPayload }

// ========================
// PARC INFORMATIQUE
// ========================
//
// Schéma « plan de travail » par franchise : une franchise peut posséder
// plusieurs configurations nommées (ParkConfig), chacune contenant des
// appareils (ParkDevice : position x/y + description). Tout utilisateur
// connecté peut consulter / compléter le parc (niveau "session", comme la
// documentation). La suppression d'une franchise supprime ses configurations
// et leurs appareils en cascade (onDelete: Cascade côté schéma +
// transaction explicite).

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
  configId: number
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

  const configId = payload.configId
  const type = cleanString(payload.type, 100)
  const label = cleanString(payload.label, 200)

  if (!Number.isInteger(configId) || configId <= 0) return null
  if (!type) return null
  if (!label) return null

  const optional = (value: unknown, maxLength: number): string | null => {
    const cleaned = cleanString(value, maxLength)
    return cleaned || null
  }

  const coord = (value: unknown): number =>
    typeof value === "number" && Number.isFinite(value) ? Math.round(value) : 0

  return {
    configId,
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
  // ========================
  // CONFIGURATIONS DE PARC
  // ========================

  // Liste des configurations de parc d'une franchise (avec nombre d'appareils).
  secureHandle(CHANNELS.PARK_CONFIG_LIST, "session", async (_event, franchiseId: number) => {
    try {
      if (!Number.isInteger(franchiseId) || franchiseId <= 0) {
        return fail("Identifiant de franchise invalide")
      }

      const configs = await getPrisma().parkConfig.findMany({
        where: { franchiseId },
        orderBy: { updatedAt: "desc" },
        include: { _count: { select: { devices: true } } },
      })

      return ok(
        configs.map((config) => ({
          id: config.id,
          name: config.name,
          deviceCount: config._count.devices,
          createdAt: config.createdAt,
          updatedAt: config.updatedAt,
          franchiseId: config.franchiseId,
        })),
      )
    } catch (error) {
      return fail(error)
    }
  })

  // Création d'une configuration nommée pour une franchise.
  secureHandle(CHANNELS.PARK_CONFIG_CREATE, "session", async (_event, payload: CreateParkConfigPayload) => {
    try {
      if (!payload || typeof payload !== "object") {
        return fail("Payload de configuration invalide")
      }

      const franchiseId = payload.franchiseId
      const name = cleanString(payload.name, 200)

      if (!Number.isInteger(franchiseId) || franchiseId <= 0) {
        return fail("Identifiant de franchise invalide")
      }
      if (!name) {
        return fail("Le nom de la configuration est requis")
      }

      // La franchise doit exister (la cascade s'occupe de la suppression).
      const franchise = await getPrisma().franchise.findUnique({
        where: { id: franchiseId },
        select: { id: true, name: true },
      })

      if (!franchise) {
        return fail("Franchise introuvable")
      }

      const config = await getPrisma().parkConfig.create({
        data: { name, franchiseId },
      })

      recordLog("PARC", "CREATE", `Configuration de parc « ${name} » créée pour la franchise « ${franchise.name} »`)

      return ok(config)
    } catch (error) {
      return fail(error)
    }
  })

  // Renommage d'une configuration.
  secureHandle(CHANNELS.PARK_CONFIG_UPDATE, "session", async (_event, { id, data: payload }: ParkConfigUpdatePayload) => {
    try {
      if (!Number.isInteger(id) || id <= 0) {
        return fail("Identifiant de configuration invalide")
      }

      const name = payload ? cleanString(payload.name, 200) : ""
      if (!name) {
        return fail("Le nom de la configuration est requis")
      }

      const config = await getPrisma().parkConfig.findUnique({
        where: { id },
        select: { id: true, name: true, franchise: { select: { name: true } } },
      })

      if (!config) {
        return fail("Configuration introuvable")
      }

      const updated = await getPrisma().parkConfig.update({
        where: { id },
        data: { name },
      })

      recordLog(
        "PARC",
        "UPDATE",
        `Configuration de parc renommée : « ${config.name} » → « ${name} » (franchise « ${config.franchise?.name ?? "?"} »)`
      )

      return ok(updated)
    } catch (error) {
      return fail(error)
    }
  })

  // Suppression d'une configuration et de ses appareils (transaction explicite).
  secureHandle(CHANNELS.PARK_CONFIG_DELETE, "session", async (_event, id: number) => {
    try {
      if (!Number.isInteger(id) || id <= 0) {
        return fail("Identifiant de configuration invalide")
      }

      const config = await getPrisma().parkConfig.findUnique({
        where: { id },
        select: { id: true, name: true, franchise: { select: { name: true } }, _count: { select: { devices: true } } },
      })

      if (!config) {
        return fail("Configuration introuvable")
      }

      await getPrisma().$transaction([
        getPrisma().parkDevice.deleteMany({ where: { configId: id } }),
        getPrisma().parkConfig.delete({ where: { id } }),
      ])

      recordLog(
        "PARC",
        "DELETE",
        `Configuration de parc « ${config.name} » supprimée pour la franchise « ${config.franchise?.name ?? "?"} » (${config._count.devices} appareil(s) en cascade)`
      )

      return ok(null)
    } catch (error) {
      return fail(error)
    }
  })

  // ========================
  // APPAREILS DE PARC
  // ========================

  // Liste des appareils d'une configuration.
  secureHandle(CHANNELS.PARK_LIST, "session", async (_event, configId: number) => {
    try {
      if (!Number.isInteger(configId) || configId <= 0) {
        return fail("Identifiant de configuration invalide")
      }

      const devices = await getPrisma().parkDevice.findMany({
        where: { configId },
        orderBy: { id: "asc" },
      })

      return ok(devices)
    } catch (error) {
      return fail(error)
    }
  })

  // Ajout d'un appareil à une configuration.
  secureHandle(CHANNELS.PARK_CREATE, "session", async (_event, payload: CreateParkDevicePayload) => {
    try {
      const data = sanitizeCreate(payload)

      if (!data) {
        return fail("Données d'appareil invalides (configuration, type et libellé requis)")
      }

      // La configuration doit exister (la cascade s'occupe de la suppression).
      const config = await getPrisma().parkConfig.findUnique({
        where: { id: data.configId },
        select: { id: true, name: true, franchise: { select: { name: true } } },
      })

      if (!config) {
        return fail("Configuration introuvable")
      }

      const device = await getPrisma().parkDevice.create({ data })

      recordLog(
        "PARC",
        "CREATE",
        `Appareil « ${data.label} » (${data.type}) ajouté à la configuration « ${config.name} » (franchise « ${config.franchise?.name ?? "?"} »)`
      )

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
        select: { id: true, type: true, label: true, config: { select: { name: true, franchise: { select: { name: true } } } } },
      })

      if (!device) {
        return fail("Appareil introuvable")
      }

      await getPrisma().parkDevice.delete({ where: { id } })

      recordLog(
        "PARC",
        "DELETE",
        `Appareil « ${device.label} » (${device.type}) supprimé de la configuration « ${device.config?.name ?? "?"} » (franchise « ${device.config?.franchise?.name ?? "?"} »)`
      )

      return ok(null)
    } catch (error) {
      return fail(error)
    }
  })
}