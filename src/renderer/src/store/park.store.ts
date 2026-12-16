import { create } from "zustand"
import type { ParkDeviceRow } from "../../../shared/ipc"
import { ParkService } from "../services/park.service"

type ParkState = {
  franchiseId: number | null
  devices: ParkDeviceRow[]
  loading: boolean
  error: string | null

  loadDevices: (franchiseId: number) => Promise<void>
  addDevice: (payload: {
    franchiseId: number
    type: string
    label: string
    x: number
    y: number
  }) => Promise<void>
  updateDevice: (id: number, data: Partial<Omit<ParkDeviceRow, "id" | "createdAt">>) => Promise<void>
  deleteDevice: (id: number) => Promise<void>
  reset: () => void
}

function formatError(error: unknown): string {
  return error instanceof Error ? error.message : "Erreur inconnue"
}

export const useParkStore = create<ParkState>((set, get) => ({
  franchiseId: null,
  devices: [],
  loading: false,
  error: null,

  loadDevices: async (franchiseId) => {
    set({ loading: true, error: null })
    try {
      const devices = await ParkService.list(franchiseId)
      set({ devices, franchiseId, loading: false })
    } catch (error) {
      set({ error: formatError(error), loading: false })
    }
  },

  addDevice: async (payload) => {
    set({ error: null })
    try {
      await ParkService.create(payload)
      await get().loadDevices(get().franchiseId as number)
    } catch (error) {
      set({ error: formatError(error) })
    }
  },

  updateDevice: async (id, data) => {
    set({ error: null })
    try {
      await ParkService.update(id, data)
      await get().loadDevices(get().franchiseId as number)
    } catch (error) {
      set({ error: formatError(error) })
    }
  },

  deleteDevice: async (id) => {
    try {
      await ParkService.delete(id)
      await get().loadDevices(get().franchiseId as number)
    } catch (error) {
      set({ error: formatError(error) })
    }
  },

  reset: () => set({ franchiseId: null, devices: [], loading: false, error: null }),
}))