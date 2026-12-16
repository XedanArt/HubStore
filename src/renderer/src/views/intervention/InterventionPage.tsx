import { useEffect, useRef, useState } from "react"
import { useInterventionStore } from "../../store/intervention.store"
import { useAttachmentStore } from "../../store/attachment.store"
import type { AttachmentView } from "../../store/attachment.store"
import type { Intervention } from "../../store/intervention.store"

export default function InterventionPage({ intervention }: { intervention: Intervention }) {
  const { updateIntervention, resolveIntervention } = useInterventionStore()

  const {
    attachments,
    loading: attachmentsLoading,
    error: attachmentsError,
    loadAttachments,
    addFiles,
    remove: removeAttachment,
    reset: resetAttachments,
  } = useAttachmentStore()

  const fileInputRef = useRef<HTMLInputElement>(null)
  const [preview, setPreview] = useState<AttachmentView | null>(null)

  // Charge les pièces jointes à l'ouverture du ticket ; nettoie
  // les object URLs quand on quitte la vue.
  useEffect(() => {
    void loadAttachments(intervention.id)
    return () => {
      resetAttachments()
    }
  }, [intervention.id, loadAttachments, resetAttachments])

  const [isEditing, setIsEditing] = useState(false)
  const [newDescription, setNewDescription] = useState(intervention.description || "")

  const handleSave = () => {
    updateIntervention(intervention.id, { description: newDescription })
    setIsEditing(false)
  }

  const handleFilesSelected = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? [])
    // Reset immédiat : permet de re-sélectionner les mêmes fichiers.
    event.target.value = ""

    if (files.length === 0) return
    await addFiles(files)
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">
        Ticket {intervention.ticketCode}
      </h1>

      <div
        className="
          p-4 rounded-xl
          bg-surface-base border border-border-base
          transition-all duration-200
          backdrop-blur-xl
        "
      >
        <p><strong>Titre :</strong> {intervention.title}</p>

        {/* Description */}
        {!isEditing ? (
          <p className="mt-2 opacity-80">
            <strong>Description :</strong> {intervention.description || "—"}
          </p>
        ) : (
          <div className="mt-2">
            <strong>Description :</strong>
            <textarea
              className="w-full mt-1 p-2 rounded bg-surface-hover border border-border-base"
              rows={4}
              value={newDescription}
              onChange={e => setNewDescription(e.target.value)}
            />
          </div>
        )}

        <p className="mt-2 opacity-80">
          <strong>Date :</strong>{" "}
          {new Date(intervention.date).toLocaleDateString("fr-FR")}
        </p>

        {intervention.resolvedAt && (
          <p className="text-green-400 mt-1">
            <strong>Résolue le :</strong>{" "}
            {new Date(intervention.resolvedAt).toLocaleDateString("fr-FR")}
          </p>
        )}

        {/* Boutons intégrés dans la card */}
        {!intervention.resolvedAt && (
          <div className="flex gap-3 mt-4">
            
            {/* Modifier */}
            {!isEditing && (
              <button
                onClick={() => setIsEditing(true)}
                className="
                  px-4 py-2 rounded-lg text-sm font-medium
                  bg-blue-500/15 text-blue-400
                  border border-blue-500/20
                  backdrop-blur-sm
                  hover:bg-blue-500/25
                  transition
                "
              >
                Modifier
              </button>
            )}

            {/* Enregistrer */}
            {isEditing && (
              <button
                onClick={handleSave}
                className="
                  px-4 py-2 rounded-lg text-sm font-medium
                  bg-blue-500/15 text-blue-400
                  border border-blue-500/20
                  backdrop-blur-sm
                  hover:bg-blue-500/25
                  transition
                "
              >
                Enregistrer
              </button>
            )}

            {/* Résoudre */}
            <button
              onClick={() => resolveIntervention(intervention.id)}
              className="
                px-4 py-2 rounded-lg text-sm font-medium
                bg-green-500/15 text-green-400
                border border-green-500/20
                backdrop-blur-sm
                hover:bg-green-500/25
                transition
              "
            >
              Résoudre
            </button>
          </div>
        )}
      </div>

      {/* ========================= */}
      {/* PIÈCES JOINTES (screenshots jpeg/png) */}
      {/* ========================= */}
      <div
        className="
          p-4 rounded-xl
          bg-surface-base border border-border-base
          transition-all duration-200
          backdrop-blur-xl
        "
      >
        <div className="flex items-center justify-between mb-3">
          <p className="font-semibold">
            Pièces jointes ({attachments.length})
          </p>

          <button
            onClick={() => fileInputRef.current?.click()}
            className="
              px-4 py-2 rounded-lg text-sm font-medium
              bg-blue-500/15 text-blue-400
              border border-blue-500/20
              backdrop-blur-sm
              hover:bg-blue-500/25
              transition
            "
          >
            + Ajouter une image
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png"
            multiple
            onChange={handleFilesSelected}
            className="hidden"
          />
        </div>

        {attachmentsError && (
          <p className="mb-3 text-sm text-red-400">
            {attachmentsError}
          </p>
        )}

        {attachmentsLoading ? (
          <p className="text-sm opacity-70">Chargement…</p>
        ) : attachments.length === 0 ? (
          <p className="text-sm opacity-70">
            Aucune pièce jointe pour ce ticket.
          </p>
        ) : (
          <div className="grid grid-cols-3 md:grid-cols-4 xl:grid-cols-6 gap-3">
            {attachments.map(att => (
              <div
                key={att.id}
                className="
                  group relative rounded-lg overflow-hidden
                  border border-border-base bg-surface-hover
                "
              >
                <button
                  onClick={() => setPreview(att)}
                  className="block w-full aspect-square"
                  title="Agrandir"
                >
                  <img
                    src={att.url}
                    alt={att.mime === "image/png" ? "Capture PNG" : "Capture JPEG"}
                    className="w-full h-full object-cover hover:opacity-80 transition"
                  />
                </button>

                <button
                  onClick={() => {
                    if (window.confirm("Supprimer cette pièce jointe ?")) {
                      void removeAttachment(att.id)
                    }
                  }}
                  className="
                    absolute top-1 right-1
                    px-2 py-1 rounded
                    text-xs font-medium
                    bg-red-500/80 text-white
                    opacity-0 group-hover:opacity-100
                    transition
                  "
                  title="Supprimer"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* LIGHTBOX */}
      {preview && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80"
          onClick={() => setPreview(null)}
        >
          <img
            src={preview.url}
            alt="Aperçu de la pièce jointe"
            className="max-w-[90vw] max-h-[90vh] rounded-xl"
          />
        </div>
      )}
    </div>
  )
}