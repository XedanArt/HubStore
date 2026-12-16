import type { AddAttachmentPayload, AttachmentRow } from "../../../shared/ipc"

export const AttachmentService = {
  async list(interventionId: number): Promise<AttachmentRow[]> {
    const res = await window.hubstore.attachments.list(interventionId)

    if (!res.success) {
      throw new Error(res.error || "Erreur lors du fetch des pièces jointes")
    }

    return res.data ?? []
  },

  async add(data: AddAttachmentPayload): Promise<AttachmentRow> {
    const res = await window.hubstore.attachments.add(data)

    if (!res.success) {
      throw new Error(res.error || "Erreur lors de l'ajout de la pièce jointe")
    }

    return res.data as AttachmentRow
  },

  /** Retourne le binaire de l'image (ArrayBuffer) pour affichage. */
  async getContent(id: number): Promise<ArrayBuffer> {
    const res = await window.hubstore.attachments.get(id)

    if (!res.success) {
      throw new Error(res.error || "Erreur lors de la lecture de la pièce jointe")
    }

    return res.data as ArrayBuffer
  },

  async delete(id: number): Promise<void> {
    const res = await window.hubstore.attachments.delete(id)

    if (!res.success) {
      throw new Error(res.error || "Erreur lors de la suppression de la pièce jointe")
    }
  },
}