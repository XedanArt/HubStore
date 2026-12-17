import type { LogFilters, LogRow } from "../../../shared/ipc"

export const LogService = {
  /**
   * Liste paginée du journal système (ADMIN uniquement côté main).
   * Filtres optionnels : catégorie, recherche plein texte, pagination.
   */
  async list(filters?: LogFilters): Promise<{ logs: LogRow[]; total: number }> {
    const res = await window.hubstore.logs.list(filters)

    if (!res.success) {
      throw new Error(res.error || "Erreur lors du chargement des logs")
    }

    const data = res.data
    return {
      logs: data?.logs ?? [],
      total: data?.total ?? 0,
    }
  },
}