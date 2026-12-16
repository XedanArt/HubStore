import { create } from "zustand"
import type { DocumentRow } from "../../../shared/ipc"
import { DocumentService } from "../services/document.service"

type ViewingDocument = {
  id: number
  title: string
  /** Blob URL du PDF, à révoquer à la fermeture de la visionneuse. */
  url: string
}

type DocumentState = {
  documents: DocumentRow[]
  loading: boolean
  error: string | null

  /** Document actuellement ouvert dans la visionneuse (null = liste). */
  viewing: ViewingDocument | null

  loadDocuments: () => Promise<void>
  addDocument: (file: File) => Promise<void>
  openDocument: (doc: DocumentRow) => Promise<void>
  closeViewer: () => void
  deleteDocument: (id: number) => Promise<void>
}

function formatError(error: unknown): string {
  return error instanceof Error ? error.message : "Erreur inconnue"
}

export const useDocumentStore = create<DocumentState>((set, get) => ({
  documents: [],
  loading: false,
  error: null,
  viewing: null,

  loadDocuments: async () => {
    set({ loading: true, error: null })
    try {
      const documents = await DocumentService.getAll()
      set({ documents, loading: false })
    } catch (error) {
      set({ error: formatError(error), loading: false })
    }
  },

  addDocument: async (file) => {
    set({ error: null })
    try {
      const content = await file.arrayBuffer()
      await DocumentService.add({
        title: file.name.replace(/\.pdf$/i, ""),
        originalName: file.name,
        content,
      })
      // Rafraîchit la liste depuis la base (source de vérité).
      await get().loadDocuments()
    } catch (error) {
      set({ error: formatError(error) })
    }
  },

  openDocument: async (doc) => {
    set({ error: null })
    try {
      const content = await DocumentService.getContent(doc.id)
      const blob = new Blob([content], { type: "application/pdf" })
      const url = URL.createObjectURL(blob)
      set({ viewing: { id: doc.id, title: doc.title, url } })
    } catch (error) {
      set({ error: formatError(error) })
    }
  },

  closeViewer: () => {
    const { viewing } = get()
    if (viewing) {
      URL.revokeObjectURL(viewing.url)
    }
    set({ viewing: null })
  },

  deleteDocument: async (id) => {
    const { viewing } = get()
    if (viewing?.id === id) {
      URL.revokeObjectURL(viewing.url)
    }
    try {
      await DocumentService.delete(id)
      await get().loadDocuments()
    } catch (error) {
      set({ error: formatError(error) })
    }
  },
}))