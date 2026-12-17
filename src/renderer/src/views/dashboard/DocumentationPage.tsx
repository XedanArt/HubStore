import { useEffect, useRef } from "react"
import { useDocumentStore } from "../../store/document.store"
import BackToDashboard from "../../components/BackToDashboard"

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} Ko`
  return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`
}

function formatDate(value: string): string {
  try {
    return new Date(value).toLocaleDateString("fr-FR")
  } catch {
    return value
  }
}

export default function DocumentationPage() {
  const {
    documents,
    loading,
    error,
    viewing,
    loadDocuments,
    addDocument,
    openDocument,
    closeViewer,
    deleteDocument,
  } = useDocumentStore()

  const fileInputRef = useRef<HTMLInputElement>(null)

  // Charge la liste à l'ouverture de la vue ; referme la visionneuse
  // si on quitte la page (révoque le Blob URL).
  useEffect(() => {
    loadDocuments()
    return () => {
      useDocumentStore.getState().closeViewer()
    }
  }, [loadDocuments])

  const handleFileSelected = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    // Reset immédiat : permet de re-sélectionner le même fichier.
    event.target.value = ""

    if (!file) return
    await addDocument(file)
  }

  // =========================
  // VISIONNEUSE (vue dédiée)
  // =========================
  if (viewing) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-4">
          <button
            onClick={closeViewer}
            className="
              px-4 py-2 rounded-lg

              bg-surface-base
              border border-border-base

              shadow-sm hover:shadow-lg
              hover:-translate-y-1 transform
              hover:bg-surface-hover

              transition
            "
          >
            ← Retour
          </button>

          <div>
            <h1 className="text-2xl font-semibold">
              {viewing.title}
            </h1>
            <p className="text-sm text-text-secondary">
              Documentation PDF
            </p>
          </div>
        </div>

        <iframe
          key={viewing.url}
          src={viewing.url}
          title={viewing.title}
          className="
            w-full h-[70vh] rounded-xl

            bg-surface-base
            border border-border-base
          "
        />
      </div>
    )
  }

  // =========================
  // LISTE
  // =========================
  return (
    <div className="space-y-6">

      {/* HEADER */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-4">
          <BackToDashboard />
          <div>
            <h1 className="text-2xl font-semibold">
              Documentation
            </h1>
            <p className="text-text-secondary">
              Consulter les documents PDF
            </p>
          </div>
        </div>

        <button
          onClick={() => fileInputRef.current?.click()}
          className="
            px-4 py-2 rounded-lg

            bg-surface-base
            border border-border-base

            shadow-sm hover:shadow-lg
            hover:-translate-y-1 transform
            hover:bg-surface-hover

            transition
          "
        >
          + Ajouter une documentation
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept="application/pdf,.pdf"
          onChange={handleFileSelected}
          className="hidden"
        />
      </div>

      {/* ERREUR */}
      {error && (
        <div className="p-4 rounded-xl border border-border-base bg-surface-base text-text-secondary">
          {error}
        </div>
      )}

      {/* LISTE */}
      {loading ? (
        <p className="text-text-secondary">Chargement…</p>
      ) : documents.length === 0 ? (
        <div className="p-6 rounded-xl bg-surface-base border border-border-base">
          <p className="text-text-secondary">
            Aucune documentation pour le moment.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {documents.map(doc => (
            <div
              key={doc.id}
              className="
                p-5 rounded-xl

                bg-surface-base
                border border-border-base

                shadow-sm hover:shadow-lg
                transition
              "
            >
              <h2 className="text-lg font-semibold mb-1">
                {doc.title}
              </h2>

              <p className="text-sm text-text-secondary mb-4">
                {formatSize(doc.size)} · ajouté le {formatDate(doc.createdAt)}
              </p>

              <div className="flex gap-3">
                <button
                  onClick={() => openDocument(doc)}
                  className="
                    px-4 py-2 rounded-lg

                    bg-surface-base
                    border border-border-base

                    shadow-sm hover:shadow-lg
                    hover:-translate-y-1 transform
                    hover:bg-surface-hover

                    transition
                  "
                >
                  Consulter
                </button>

                <button
                  onClick={() => {
                    if (window.confirm(`Supprimer la documentation « ${doc.title} » ?`)) {
                      void deleteDocument(doc.id)
                    }
                  }}
                  className="
                    px-4 py-2 rounded-lg

                    bg-red-500/15
                    text-red-400
                    border border-red-500/20

                    shadow-sm hover:shadow-lg
                    hover:-translate-y-1 transform
                    hover:bg-red-500/25

                    transition
                  "
                >
                  Supprimer
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

    </div>
  )
}