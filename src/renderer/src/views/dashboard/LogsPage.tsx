import { useEffect } from "react"
import type { LogCategory, LogRow } from "../../../../shared/ipc"
import { useLogStore } from "../../store/log.store"
import BackToDashboard from "../../components/BackToDashboard"

/** Libellés français des catégories de logs. */
const CATEGORY_LABELS: Record<LogCategory, string> = {
  AUTH: "Authentification",
  USER: "Utilisateurs",
  ENTREE: "Entrées",
  PARC: "Parcs informatiques",
  DOC: "Documentation",
  PIECE: "Pièces jointes",
}

const CATEGORY_ORDER: LogCategory[] = ["AUTH", "USER", "ENTREE", "PARC", "DOC", "PIECE"]

const ALL_CATEGORIES = "TOUTES"

function formatDateTime(value: string): string {
  try {
    return new Date(value).toLocaleString("fr-FR", {
      dateStyle: "short",
      timeStyle: "medium",
    })
  } catch {
    return value
  }
}

export default function LogsPage() {
  const {
    logs,
    total,
    loading,
    loadingMore,
    error,
    category,
    search,
    load,
    loadMore,
    setCategory,
    setSearch,
  } = useLogStore()

  useEffect(() => {
    load().catch(err =>
      console.error("Erreur de chargement des logs :", err)
    )
  }, [load])

  const hasMore = logs.length < total

  return (
    <div className="space-y-6">

      {/* HEADER */}
      <div className="flex items-center gap-4">
        <BackToDashboard />
        <div>
          <h1 className="text-2xl font-semibold">
            Logs système
          </h1>
          <p className="text-text-secondary">
            Journal des actions de l'application (réservé aux administrateurs) — {total} entrée{total > 1 ? "s" : ""}
          </p>
        </div>
      </div>

      {/* FILTRES */}
      <div className="space-y-3">
        {/* Chips de catégories */}
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setCategory(null)}
            className={`
              px-4 py-2 rounded-lg

              border border-border-base
              transition

              ${category === null
                ? "bg-surface-hover font-semibold"
                : "hover:bg-surface-hover"
              }
            `}
          >
            Toutes
          </button>

          {CATEGORY_ORDER.map(cat => (
            <button
              key={cat}
              onClick={() => setCategory(category === cat ? null : cat)}
              className={`
                px-4 py-2 rounded-lg

                border border-border-base
                transition

                ${category === cat
                  ? "bg-surface-hover font-semibold"
                  : "hover:bg-surface-hover"
                }
              `}
            >
              {CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>

        {/* Recherche */}
        <div className="flex gap-2">
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Rechercher (message, utilisateur, action)…"
            className="
              flex-1 px-3 py-2 rounded-lg

              bg-transparent
              border border-border-base
            "
          />
          <button
            onClick={() => load().catch(err => console.error(err))}
            className="
              px-4 py-2 rounded-lg

              border border-border-base

              hover:bg-surface-hover
              transition
            "
          >
            Actualiser
          </button>
        </div>
      </div>

      {/* ERREUR */}
      {error && (
        <div className="p-4 rounded-xl border border-border-base bg-surface-base text-text-secondary">
          {error}
        </div>
      )}

      {/* LISTE */}
      <div className="space-y-2">
        {loading ? (
          <div className="p-6 rounded-xl bg-surface-base border border-border-base">
            <p className="text-text-secondary">
              Chargement des journaux…
            </p>
          </div>
        ) : logs.length === 0 ? (
          <div className="p-6 rounded-xl bg-surface-base border border-border-base">
            <p className="text-text-secondary">
              Aucun log pour ces filtres.
            </p>
          </div>
        ) : (
          logs.map(log => (
            <LogCard key={log.id} log={log} />
          ))
        )}
      </div>

      {/* CHARGER PLUS */}
      {hasMore && !loading && (
        <div className="flex justify-center">
          <button
            onClick={() => loadMore().catch(err => console.error(err))}
            disabled={loadingMore}
            className="
              px-4 py-2 rounded-lg

              bg-surface-base
              border border-border-base

              shadow-sm hover:shadow-lg
              hover:-translate-y-1 transform
              hover:bg-surface-hover

              transition
              disabled:opacity-60 disabled:hover:translate-y-0
            "
          >
            {loadingMore ? "Chargement…" : "Charger plus"}
          </button>
        </div>
      )}
    </div>
  )
}

/** Une ligne du journal : date, catégorie, action, message, acteur. */
function LogCard({ log }: { log: LogRow }) {
  return (
    <div
      className="
        flex items-start justify-between gap-4

        p-4 rounded-xl

        bg-surface-base
        border border-border-base
      "
    >
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-text-secondary">
            {formatDateTime(log.createdAt)}
          </span>
          <span className="
            px-2 py-0.5 rounded-lg

            border border-border-base

            text-xs font-semibold
          ">
            {CATEGORY_LABELS[log.category] ?? log.category}
          </span>
          <span className="font-semibold">
            {log.action}
          </span>
        </div>

        <p className="mt-1 break-words">
          {log.message}
        </p>
      </div>

      <div className="shrink-0 text-sm text-text-secondary">
        {log.username}
      </div>
    </div>
  )
}