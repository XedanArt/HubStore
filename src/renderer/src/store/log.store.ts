import { create } from "zustand"
import type { LogCategory, LogFilters, LogRow } from "../../../shared/ipc"
import { LogService } from "../services/log.service"

const PAGE_SIZE = 50

type LogState = {
  logs: LogRow[]
  total: number
  loading: boolean
  loadingMore: boolean
  error: string | null

  /** Catégorie active du filtre (null = toutes). */
  category: LogCategory | null
  /** Recherche plein texte (message / utilisateur / action). */
  search: string

  /** Recharge la liste depuis le début (reset pagination). */
  load: () => Promise<void>
  /** Ajoute la page suivante (bouton « Charger plus »). */
  loadMore: () => Promise<void>
  setCategory: (category: LogCategory | null) => Promise<void>
  setSearch: (search: string) => Promise<void>
  reset: () => void
}

function formatError(error: unknown): string {
  return error instanceof Error ? error.message : "Erreur inconnue"
}

/** Construit les filtres courants pour le fetch IPC. */
function currentFilters(state: LogState, take: number, skip = 0): LogFilters {
  const filters: LogFilters = { take }
  if (skip > 0) filters.skip = skip
  if (state.category) filters.category = state.category
  const trimmed = state.search.trim().slice(0, 200)
  if (trimmed) filters.search = trimmed
  return filters
}

export const useLogStore = create<LogState>((set, get) => ({
  logs: [],
  total: 0,
  loading: false,
  loadingMore: false,
  error: null,
  category: null,
  search: "",

  load: async () => {
    set({ loading: true, error: null })
    try {
      const { logs, total } = await LogService.list(currentFilters(get(), PAGE_SIZE))
      set({ logs, total, loading: false })
    } catch (error) {
      set({ error: formatError(error), loading: false })
    }
  },

  loadMore: async () => {
    const state = get()
    if (state.loadingMore) return
    set({ loadingMore: true })
    try {
      // Pagination incrémentale : on saute les entrées déjà affichées.
      const skip = get().logs.length
      const { logs, total } = await LogService.list(
        currentFilters(state, PAGE_SIZE, skip)
      )
      // Fusion défensive (de nouvelles entrées peuvent être apparues en tête).
      set((prev) => {
        const seen = new Set(prev.logs.map(l => l.id))
        const merged = [...prev.logs, ...logs.filter(l => !seen.has(l.id))]
        return { logs: merged, total, loadingMore: false }
      })
    } catch (error) {
      set({ error: formatError(error), loadingMore: false })
    }
  },

  setCategory: async (category) => {
    set({ category })
    await get().load()
  },

  setSearch: async (search) => {
    set({ search })
    await get().load()
  },

  reset: () => {
    set({ logs: [], total: 0, loading: false, loadingMore: false, error: null, category: null, search: "" })
  },
}))