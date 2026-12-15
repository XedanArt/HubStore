import type { InterventionUpdatePayload } from "../../../shared/ipc"

export const InterventionService = {
  getAll: () => window.hubstore.db.getInterventions(),

  create: (data: {
    title: string
    description?: string
    siteId: number
    date: string
    resolvedAt?: string | null
    createdById?: number
  }) => window.hubstore.db.createIntervention(data),

  update: (id: number, data: InterventionUpdatePayload) =>
    window.hubstore.db.updateIntervention(id, data),

  /** ADMIN — supprime l'intervention. */
  delete: async (id: number): Promise<void> => {
    const res = await window.hubstore.db.deleteIntervention(id)

    if (!res.success) {
      throw new Error(res.error || "Erreur lors de la suppression")
    }
  },
}
