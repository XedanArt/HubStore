import type { CreateUserPayload, UserRow } from "../../../shared/ipc"

export const UserService = {
  async getAll(): Promise<UserRow[]> {
    const res = await window.hubstore.user.getUsers()

    if (!res.success) {
      throw new Error(res.error || "Erreur lors du fetch des utilisateurs")
    }

    return res.data ?? []
  },

  async create(data: CreateUserPayload): Promise<UserRow> {
    const res = await window.hubstore.user.createUser(data)

    if (!res.success) {
      throw new Error(res.error || "Erreur lors de la création")
    }

    return res.data as UserRow
  },

  /** Le main-process refuse de supprimer le dernier ADMIN restant. */
  async delete(id: number): Promise<void> {
    const res = await window.hubstore.user.deleteUser(id)

    if (!res.success) {
      throw new Error(res.error || "Erreur lors de la suppression")
    }
  },
}