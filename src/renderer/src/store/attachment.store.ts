import { create } from "zustand"
import type { AttachmentRow } from "../../../shared/ipc"
import { AttachmentService } from "../services/attachment.service"

export type AttachmentView = AttachmentRow & {
  /** Object URL de l'image, révoquée au chargement suivant / suppression. */
  url: string
}

type AttachmentState = {
  interventionId: number | null
  attachments: AttachmentView[]
  loading: boolean
  error: string | null

  loadAttachments: (interventionId: number) => Promise<void>
  addFiles: (files: File[]) => Promise<void>
  remove: (id: number) => Promise<void>
  reset: () => void
}

function formatError(error: unknown): string {
  return error instanceof Error ? error.message : "Erreur inconnue"
}

function revokeAll(attachments: AttachmentView[]): void {
  for (const att of attachments) {
    URL.revokeObjectURL(att.url)
  }
}

export const useAttachmentStore = create<AttachmentState>((set, get) => ({
  interventionId: null,
  attachments: [],
  loading: false,
  error: null,

  loadAttachments: async (interventionId) => {
    set({ loading: true, error: null })
    try {
      const rows = await AttachmentService.list(interventionId)
      // Libère les object URLs précédentes avant de charger la nouvelle liste.
      revokeAll(get().attachments)

      const attachments: AttachmentView[] = await Promise.all(
        rows.map(async (row) => {
          const content = await AttachmentService.getContent(row.id)
          return { ...row, url: URL.createObjectURL(new Blob([content], { type: row.mime })) }
        }),
      )
      set({ attachments, interventionId, loading: false })
    } catch (error) {
      set({ error: formatError(error), loading: false })
    }
  },

  addFiles: async (files) => {
    set({ error: null })
    try {
      for (const file of files) {
        const content = await file.arrayBuffer()
        await AttachmentService.add({
          interventionId: get().interventionId as number,
          mime: file.type === "image/png" ? "image/png" : "image/jpeg",
          originalName: file.name,
          content,
        })
      }
      await get().loadAttachments(get().interventionId as number)
    } catch (error) {
      set({ error: formatError(error) })
    }
  },

  remove: async (id) => {
    try {
      await AttachmentService.delete(id)
      const next = get().attachments.filter((att) => att.id !== id)
      const removed = get().attachments.find((att) => att.id === id)
      if (removed) {
        URL.revokeObjectURL(removed.url)
      }
      set({ attachments: next })
    } catch (error) {
      set({ error: formatError(error) })
    }
  },

  reset: () => {
    revokeAll(get().attachments)
    set({ interventionId: null, attachments: [], loading: false, error: null })
  },
}))