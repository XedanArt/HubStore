import type { CreateFranchisePayload, FranchiseRow } from "../../../shared/ipc"

export const FranchiseService = {
  async getAll(): Promise<FranchiseRow[]> {
    const res = await window.hubstore.db.getFranchises()

    if (!res.success) {
      throw new Error(res.error || "Erreur lors du fetch des franchises")
    }

    return res.data ?? []
  },

  async create(data: CreateFranchisePayload): Promise<FranchiseRow | undefined> {
    const res = await window.hubstore.db.createFranchise(data)

    if (!res.success) {
      throw new Error(res.error || "Erreur lors de la création")
    }

    return res.data
  },

  /** ADMIN — supprime la franchise et, en cascade, ses sites et interventions. */
  async delete(id: number): Promise<void> {
    const res = await window.hubstore.db.deleteFranchise(id)

    if (!res.success) {
      throw new Error(res.error || "Erreur lors de la suppression")
    }
  },
}