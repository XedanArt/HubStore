import { create } from "zustand"
import type { ParkConfigRow, ParkDeviceRow } from "../../../shared/ipc"
import { ParkService } from "../services/park.service"

type ParkState = {
  franchiseId: number | null
  configs: ParkConfigRow[]
  activeConfigId: number | null
  devices: ParkDeviceRow[]
  loading: boolean
  error: string | null

  /** Étape 2 : liste des configurations de parc d'une franchise. */
  loadConfigs: (franchiseId: number) => Promise<void>
  /** Retourne la configuration créée (ou null en cas d'échec). */
  createConfig: (name: string) => Promise<ParkConfigRow | null>
  updateConfig: (id: number, name: string) => Promise<void>
  deleteConfig: (id: number) => Promise<void>

  /** Étape 3 : appareils d'une configuration (schéma). */
  loadDevices: (configId: number) => Promise<void>
  addDevice: (payload: {
    configId: number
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
  configs: [],
  activeConfigId: null,
  devices: [],
  loading: false,
  error: null,

  loadConfigs: async (franchiseId) => {
    set({ loading: true, error: null })
    try {
      const configs = await ParkService.listConfigs(franchiseId)
      set({ configs, franchiseId, loading: false })
    } catch (error) {
      set({ error: formatError(error), loading: false })
    }
  },

  createConfig: async (name) => {
    set({ error: null })
    try {
      const config = await ParkService.createConfig({
        franchiseId: get().franchiseId as number,
        name,
      })
      await get().loadConfigs(get().franchiseId as number)
      return config
    } catch (error) {
      set({ error: formatError(error) })
      return null
    }
  },

  updateConfig: async (id, name) => {
    set({ error: null })
    try {
      await ParkService.updateConfig(id, { name })
      await get().loadConfigs(get().franchiseId as number)
    } catch (error) {
      set({ error: formatError(error) })
    }
  },

  deleteConfig: async (id) => {
    set({ error: null })
    try {
      await ParkService.deleteConfig(id)
      if (get().activeConfigId === id) {
        set({ activeConfigId: null, devices: [] })
      }
      await get().loadConfigs(get().franchiseId as number)
    } catch (error) {
      set({ error: formatError(error) })
    }
  },

  loadDevices: async (configId) => {
    set({ loading: true, error: null })
    try {
      const devices = await ParkService.list(configId)
      set({ devices, activeConfigId: configId, loading: false })
    } catch (error) {
      set({ error: formatError(error), loading: false })
    }
  },

  addDevice: async (payload) => {
    set({ error: null })
    try {
      await ParkService.create(payload)
      await get().loadDevices(get().activeConfigId as number)
    } catch (error) {
      set({ error: formatError(error) })
    }
  },

  updateDevice: async (id, data) => {
    set({ error: null })
    try {
      await ParkService.update(id, data)
      await get().loadDevices(get().activeConfigId as number)
    } catch (error) {
      set({ error: formatError(error) })
    }
  },

  deleteDevice: async (id) => {
    set({ error: null })
    try {
      await ParkService.delete(id)
      await get().loadDevices(get().activeConfigId as number)
    } catch (error) {
      set({ error: formatError(error) })
    }
  },

  reset: () =>
    set({
      franchiseId: null,
      configs: [],
      activeConfigId: null,
      devices: [],
      loading: false,
      error: null,
    }),
}))