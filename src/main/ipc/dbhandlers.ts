import bcrypt from "bcryptjs"
import { getPrisma } from "../database.js"
import { secureHandle, clientError } from "../security.js"
import { deleteAttachmentFilesForInterventions } from "./attachments.js"
import { recordLog } from "./logs.js"
import {
  CHANNELS,
  type CreateUserPayload,
  type CreateFranchisePayload,
  type CreateSitePayload,
  type InterventionCreatePayload,
  type InterventionUpdatePayload,
} from "../../shared/ipc.js"

function fail(error: unknown): { success: false; error: string } {
  return { success: false, error: clientError(error) }
}

function ok<T>(data: T): { success: true; data: T } {
  return { success: true, data }
}

export function registerDbHandlers() {
  // ========================
  // USERS (ADMIN only)
  // ========================

  secureHandle(CHANNELS.USER_GET_ALL, "ADMIN", async () => {
    try {
      const users = await getPrisma().user.findMany({
        select: {
          id: true,
          username: true,
          role: true,
        },
      })
      return ok(users)
    } catch (error) {
      return fail(error)
    }
  })

  secureHandle(CHANNELS.USER_CREATE, "ADMIN", async (_event, payload: CreateUserPayload) => {
    try {
      const { username, password, role } = payload

      const existing = await getPrisma().user.findUnique({
        where: { username },
      })

      if (existing) {
        return fail("Utilisateur déjà existant")
      }

      const hashedPassword = await bcrypt.hash(password, 10)

      const user = await getPrisma().user.create({
        data: {
          username,
          password: hashedPassword,
          role,
        },
        select: { id: true, username: true, role: true },
      })

      recordLog("USER", "CREATE", `Utilisateur « ${user.username} » créé (rôle ${user.role})`)

      return ok(user)
    } catch (error) {
      return fail(error)
    }
  })

  secureHandle(CHANNELS.USER_DELETE, "ADMIN", async (_event, id: number) => {
    try {
      const user = await getPrisma().user.findUnique({
        where: { id },
      })

      if (!user) {
        return fail("Utilisateur introuvable")
      }

      if (user.role === "ADMIN") {
        const adminCount = await getPrisma().user.count({
          where: { role: "ADMIN" },
        })

        if (adminCount <= 1) {
          return fail("Impossible de supprimer le dernier admin")
        }
      }

      await getPrisma().user.delete({
        where: { id },
      })

      recordLog("USER", "DELETE", `Utilisateur « ${user.username} » supprimé (rôle ${user.role})`)

      return ok(null)
    } catch (error) {
      return fail(error)
    }
  })

  // ========================
  // FRANCHISES (session required)
  // ========================

  secureHandle(CHANNELS.FRANCHISE_GET_ALL, "session", async () => {
    try {
      const data = await getPrisma().franchise.findMany({
        include: { sites: true },
      })
      return ok(data)
    } catch (error) {
      return fail(error)
    }
  })

  secureHandle(CHANNELS.FRANCHISE_CREATE, "session", async (_event, payload: CreateFranchisePayload) => {
    try {
      const data = await getPrisma().franchise.create({
        data: payload,
      })

      recordLog("ENTREE", "CREATE", `Franchise « ${data.name} » créée (code ${data.code})`)

      return ok(data)
    } catch (error) {
      return fail(error)
    }
  })

  // ========================
  // SITES (session required)
  // ========================

  secureHandle(CHANNELS.SITE_GET_ALL, "session", async () => {
    try {
      const sites = await getPrisma().site.findMany({
        include: { franchise: true },
      })
      return ok(sites)
    } catch (error) {
      return fail(error)
    }
  })

  secureHandle(CHANNELS.SITE_CREATE, "session", async (_event, data: CreateSitePayload) => {
    try {
      const site = await getPrisma().site.create({ data })

      const franchise = await getPrisma().franchise.findUnique({
        where: { id: data.franchiseId },
        select: { name: true },
      })
      recordLog("ENTREE", "CREATE", `Site « ${site.name} » créé (franchise ${franchise?.name ?? "?"})`)

      return ok(site)
    } catch (error) {
      return fail(error)
    }
  })

  // ========================
  // INTERVENTIONS (session required)
  // ========================

  secureHandle(CHANNELS.INTERVENTION_GET_ALL, "session", async () => {
    try {
      const interventions = await getPrisma().intervention.findMany({
        include: {
          site: {
            include: { franchise: true },
          },
          // Public fields only — never include the password hash.
          createdBy: {
            select: { id: true, username: true, role: true },
          },
        },
        orderBy: {
          date: "desc",
        },
      })
      return ok(interventions)
    } catch (error) {
      return fail(error)
    }
  })

  secureHandle(CHANNELS.INTERVENTION_CREATE, "session", async (_event, data: InterventionCreatePayload) => {
    try {
      const { siteId, createdById } = data

      if (!siteId) {
        return fail("Site manquant")
      }

      const site = await getPrisma().site.findUnique({
        where: { id: siteId },
        include: { franchise: true },
      })

      if (!site) {
        return fail("Site introuvable")
      }

      // Atomic ticket numbering: findNext + create run in a single
      // transaction so two concurrent creates can't get the same number.
      const intervention = await getPrisma().$transaction(async (tx) => {
        const last = await tx.intervention.findFirst({
          where: {
            site: {
              franchiseId: site.franchiseId,
            },
          },
          orderBy: {
            ticketNumber: "desc",
          },
        })

        const nextNumber = last ? last.ticketNumber + 1 : 1
        const ticketCode = `${site.franchise.code}${String(nextNumber).padStart(5, "0")}`

        return tx.intervention.create({
          data: {
            ...data,
            createdById: createdById ?? null,
            ticketNumber: nextNumber,
            ticketCode,
          },
        })
      })

      recordLog(
        "ENTREE",
        "CREATE",
        `Intervention ${intervention.ticketCode} créée (« ${intervention.title} », site ${site.name})`
      )

      return ok(intervention)
    } catch (error) {
      console.error("CREATE INTERVENTION ERROR:", error)
      return fail(error)
    }
  })

  secureHandle(CHANNELS.INTERVENTION_UPDATE, "session", async (_event, payload: { id: number; data: InterventionUpdatePayload }) => {
    try {
      const { id, data } = payload

      // Fetch AVANT l'update : permet de distinguer une résolution
      // (resolvedAt null → valeur) d'une simple mise à jour.
      const before = await getPrisma().intervention.findUnique({
        where: { id },
        select: { id: true, resolvedAt: true, ticketCode: true, title: true },
      })

      const updated = await getPrisma().intervention.update({
        where: { id },
        data,
      })

      if (before && !before.resolvedAt && updated.resolvedAt) {
        recordLog("ENTREE", "RESOLVE", `Intervention ${updated.ticketCode} résolue (« ${updated.title} »)`)
      } else if (before) {
        recordLog("ENTREE", "UPDATE", `Intervention ${updated.ticketCode} mise à jour (« ${updated.title} »)`)
      }

      return ok(updated)
    } catch (error) {
      console.error("UPDATE INTERVENTION ERROR:", error)
      return fail(error)
    }
  })

  // ========================
  // SUPPRESSIONS (ADMIN only)
  // Le schéma Prisma déclare déjà onDelete: Cascade, mais on explicite la
  // cascade dans une transaction : comportement garanti même si le pragma
  // foreign_keys venait à être désactivé, et rollback atomique en cas
  // d'échec.
  // ========================

  secureHandle(CHANNELS.FRANCHISE_DELETE, "ADMIN", async (_event, id: number) => {
    try {
      if (!Number.isInteger(id) || id <= 0) {
        return fail("Identifiant de franchise invalide")
      }

      // Collecte des interventions impactées AVANT suppression, pour
      // pouvoir nettoyer leurs fichiers pièces jointes APRÈS commit.
      const impactedInterventionIds = await getPrisma().intervention
        .findMany({
          where: { site: { franchiseId: id } },
          select: { id: true },
        })
        .then((rows) => rows.map((r) => r.id))

      // Noms pour le journal (avant suppression).
      const franchise = await getPrisma().franchise.findUnique({
        where: { id },
        select: { name: true, code: true },
      })

      await getPrisma().$transaction(async (tx) => {
        const sites = await tx.site.findMany({
          where: { franchiseId: id },
          select: { id: true },
        })

        if (sites.length > 0) {
          await tx.intervention.deleteMany({
            where: { siteId: { in: sites.map((s) => s.id) } },
          })
          await tx.site.deleteMany({ where: { franchiseId: id } })
        }

        // Configurations de parc + appareils (cascade explicite).
        await tx.parkDevice.deleteMany({
          where: { config: { franchiseId: id } },
        })
        await tx.parkConfig.deleteMany({ where: { franchiseId: id } })

        await tx.franchise.delete({ where: { id } })
      })

      await deleteAttachmentFilesForInterventions(impactedInterventionIds)

      recordLog(
        "ENTREE",
        "DELETE",
        `Franchise « ${franchise?.name ?? "?"} » supprimée (${impactedInterventionIds.length} interventions en cascade)`
      )

      return ok(null)
    } catch (error) {
      return fail(error)
    }
  })

  secureHandle(CHANNELS.SITE_DELETE, "ADMIN", async (_event, id: number) => {
    try {
      if (!Number.isInteger(id) || id <= 0) {
        return fail("Identifiant de site invalide")
      }

      const impactedInterventionIds = await getPrisma().intervention
        .findMany({ where: { siteId: id }, select: { id: true } })
        .then((rows) => rows.map((r) => r.id))

      // Nom + franchise pour le journal (avant suppression).
      const site = await getPrisma().site.findUnique({
        where: { id },
        select: { name: true, franchise: { select: { name: true } } },
      })

      await getPrisma().$transaction(async (tx) => {
        await tx.intervention.deleteMany({ where: { siteId: id } })
        await tx.site.delete({ where: { id } })
      })

      await deleteAttachmentFilesForInterventions(impactedInterventionIds)

      recordLog(
        "ENTREE",
        "DELETE",
        `Site « ${site?.name ?? "?"} » supprimé (franchise ${site?.franchise.name ?? "?"}, ${impactedInterventionIds.length} interventions en cascade)`
      )

      return ok(null)
    } catch (error) {
      return fail(error)
    }
  })

  secureHandle(CHANNELS.INTERVENTION_DELETE, "ADMIN", async (_event, id: number) => {
    try {
      if (!Number.isInteger(id) || id <= 0) {
        return fail("Identifiant d'intervention invalide")
      }

      // Ticket + titre pour le journal (avant suppression).
      const intervention = await getPrisma().intervention.findUnique({
        where: { id },
        select: { id: true, ticketCode: true, title: true },
      })

      await getPrisma().intervention.delete({ where: { id } })

      await deleteAttachmentFilesForInterventions([id])

      recordLog("ENTREE", "DELETE", `Intervention ${intervention?.ticketCode ?? "?"} supprimée (« ${intervention?.title ?? "?"} »)`)

      return ok(null)
    } catch (error) {
      return fail(error)
    }
  })
}