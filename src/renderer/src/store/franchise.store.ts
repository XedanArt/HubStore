import { create } from "zustand"
import { FranchiseService } from "../services/franchise.service"

export type Site = {
  id: number
  name: string
  phone?: string | null
  description?: string | null
  franchiseId: number
}

export type Franchise = {
  id: number
  name: string
  code: string        
  sites: Site[]
}

type FranchiseState = {
  franchises: Franchise[]
  selectedFranchise: Franchise | null
  selectedSite: Site | null

  loadFranchises: () => Promise<void>
  createFranchise: (payload: { name: string; code: string }) => Promise<void>
  /** ADMIN — supprime la franchise et, en cascade, ses sites et interventions. */
  deleteFranchise: (id: number) => Promise<void>

  selectFranchise: (franchise: Franchise | null) => void
  selectSite: (site: Site) => void
  resetSelection: () => void
}

export const useFranchiseStore = create<FranchiseState>((set) => ({
  franchises: [],

  selectedFranchise: null,
  selectedSite: null,

  loadFranchises: async () => {
  const data = await FranchiseService.getAll()
  console.log("Franchises loaded:", data)
  set({ franchises: [...data] })
  },


  createFranchise: async (payload) => {
  await FranchiseService.create(payload)
  const data = await FranchiseService.getAll()
  set({ franchises: [...data] })
  },

  deleteFranchise: async (id) => {
  await FranchiseService.delete(id)
  const data = await FranchiseService.getAll()
  set((state) => ({
    franchises: [...data],
    // Si la franchise supprimée était sélectionnée, on réinitialise la
    // sélection (le site sélectionné appartient forcément à sa liste).
    selectedFranchise:
      state.selectedFranchise?.id === id ? null : state.selectedFranchise,
    selectedSite: state.selectedFranchise?.id === id ? null : state.selectedSite,
  }))
  },


  selectFranchise: (franchise) =>
    set({
      selectedFranchise: franchise,
      selectedSite: null,
    }),

  selectSite: (site) =>
    set({
      selectedSite: site,
    }),

  resetSelection: () =>
    set({
      selectedFranchise: null,
      selectedSite: null,
    }),
}))
