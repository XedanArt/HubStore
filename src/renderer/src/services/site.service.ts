export const SiteService = {
  getAll: () => window.hubstore.db.getSites(),

  create: (payload: {
    name: string
    franchiseId: number
    phone?: string | null
    description?: string | null
  }) => window.hubstore.db.createSite(payload),

  /** ADMIN — supprime le site et, en cascade, ses interventions. */
  delete: async (id: number): Promise<void> => {
    const res = await window.hubstore.db.deleteSite(id)

    if (!res.success) {
      throw new Error(res.error || "Erreur lors de la suppression")
    }
  },
}
