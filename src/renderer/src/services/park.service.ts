import type {
  CreateParkConfigPayload,
  CreateParkDevicePayload,
  ParkConfigRow,
  ParkDeviceRow,
  UpdateParkConfigPayload,
  UpdateParkDevicePayload,
} from "../../../shared/ipc"

export const ParkService = {
  // ========================
  // CONFIGURATIONS DE PARC
  // ========================

  async listConfigs(franchiseId: number): Promise<ParkConfigRow[]> {
    const res = await window.hubstore.park.listConfigs(franchiseId)

    if (!res.success) {
      throw new Error(res.error || "Erreur lors du fetch des configurations de parc")
    }

    return res.data ?? []
  },

  async createConfig(data: CreateParkConfigPayload): Promise<ParkConfigRow> {
    const res = await window.hubstore.park.createConfig(data)

    if (!res.success) {
      throw new Error(res.error || "Erreur lors de la création de la configuration")
    }

    return res.data as ParkConfigRow
  },

  async updateConfig(id: number, data: UpdateParkConfigPayload): Promise<ParkConfigRow> {
    const res = await window.hubstore.park.updateConfig(id, data)

    if (!res.success) {
      throw new Error(res.error || "Erreur lors du renommage de la configuration")
    }

    return res.data as ParkConfigRow
  },

  async deleteConfig(id: number): Promise<void> {
    const res = await window.hubstore.park.deleteConfig(id)

    if (!res.success) {
      throw new Error(res.error || "Erreur lors de la suppression de la configuration")
    }
  },

  // ========================
  // APPAREILS DE PARC
  // ========================

  async list(configId: number): Promise<ParkDeviceRow[]> {
    const res = await window.hubstore.park.list(configId)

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