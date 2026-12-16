import type { AddDocumentPayload, DocumentRow } from "../../../shared/ipc"

export const DocumentService = {
  async getAll(): Promise<DocumentRow[]> {
    const res = await window.hubstore.docs.getDocuments()

    if (!res.success) {
      throw new Error(res.error || "Erreur lors du fetch des documents")
    }

    return res.data ?? []
  },

  async add(data: AddDocumentPayload): Promise<DocumentRow> {
    const res = await window.hubstore.docs.addDocument(data)

    if (!res.success) {
      throw new Error(res.error || "Erreur lors de l'ajout du document")
    }

    return res.data as DocumentRow
  },

  /** Retourne le binaire du PDF (ArrayBuffer) pour la visionneuse. */
  async getContent(id: number): Promise<ArrayBuffer> {
    const res = await window.hubstore.docs.getDocument(id)

    if (!res.success) {
      throw new Error(res.error || "Erreur lors de la lecture du document")
    }

    return res.data as ArrayBuffer
  },

  async delete(id: number): Promise<void> {
    const res = await window.hubstore.docs.deleteDocument(id)

    if (!res.success) {
      throw new Error(res.error || "Erreur lors de la suppression du document")
    }
  },
}