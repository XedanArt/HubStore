import type {
  CreateParkDevicePayload,
  ParkDeviceRow,
  UpdateParkDevicePayload,
} from "../../../shared/ipc"

export const ParkService = {
  async list(franchiseId: number): Promise<ParkDeviceRow[]> {
    const res = await window.hubstore.park.list(franchiseId)

    if (!res.success) {
      throw new Error(res.error || "Erreur lors du fetch du parc informatique")
    }

    return res.data ?? []
  },

  async create(data: CreateParkDevicePayload): Promise<ParkDeviceRow> {
    const res = await window.hubstore.park.create(data)

    if (!res.success) {
      throw new Error(res.error || "Erreur lors de l'ajout de l'appareil")
    }

    return res.data as ParkDeviceRow
  },

  async update(id: number, data: UpdateParkDevicePayload): Promise<ParkDeviceRow> {
    const res = await window.hubstore.park.update(id, data)

    if (!res.success) {
      throw new Error(res.error || "Erreur lors de la mise à jour de l'appareil")
    }

    return res.data as ParkDeviceRow
  },

  async delete(id: number): Promise<void> {
    const res = await window.hubstore.park.delete(id)

    if (!res.success) {
      throw new Error(res.error || "Erreur lors de la suppression de l'appareil")
    }
  },
}