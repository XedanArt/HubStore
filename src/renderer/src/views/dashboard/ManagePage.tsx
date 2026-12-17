import { useEffect, useState } from "react"
import { useFranchiseStore } from "../../store/franchise.store"
import { useInterventionStore } from "../../store/intervention.store"
import { useSiteStore } from "../../store/site.store"
import BackToDashboard from "../../components/BackToDashboard"

export default function ManagePage() {
  const { franchises, loadFranchises, deleteFranchise } = useFranchiseStore()
  const { sites, loadSites, deleteSite } = useSiteStore()
  const { interventions, loadInterventions, deleteIntervention } =
    useInterventionStore()

  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    // Les trois listes sont chargées au mount ; chaque chargement est
    // indépendant, un échec sur l'un n'empêche pas les autres.
    loadFranchises().catch(err =>
      setError(err instanceof Error ? err.message : String(err))
    )
    loadSites().catch(err =>
      setError(err instanceof Error ? err.message : String(err))
    )
    loadInterventions().catch(err =>
      setError(err instanceof Error ? err.message : String(err))
    )
  }, [loadFranchises, loadSites, loadInterventions])

  const runDelete = async (action: () => Promise<void>) => {
    setError(null)
    try {
      await action()
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    }
  }

  return (
    <div className="space-y-6">

      {/* HEADER */}
      <div className="flex items-center gap-4">
        <BackToDashboard />
        <div>
          <h1 className="text-2xl font-semibold">
            Gestion des entrées
          </h1>
          <p className="text-text-secondary">
            Supprimer des franchises, sites ou interventions (réservé aux
            administrateurs)
          </p>
        </div>
      </div>

      {/* ERREUR */}
      {error && (
        <div className="p-4 rounded-xl border border-border-base bg-surface-base text-text-secondary">
          {error}
        </div>
      )}

      {/* FRANCHISES */}
      <section className="space-y-2">
        <h2 className="text-lg font-semibold">
          Franchises
          <span className="ml-2 text-sm font-normal text-text-secondary">
            la suppression d'une franchise supprime en cascade ses sites et
            interventions
          </span>
        </h2>

        {franchises.length === 0 ? (
          <div className="p-6 rounded-xl bg-surface-base border border-border-base">
            <p className="text-text-secondary">
              Aucune franchise pour le moment.
            </p>
          </div>
        ) : (
          franchises.map(franchise => (
            <div
              key={franchise.id}
              className="
                flex items-center justify-between gap-4

                p-4 rounded-xl

                bg-surface-base
                border border-border-base
              "
            >
              <div>
                <p className="font-semibold">
                  {franchise.name}
                  <span className="ml-2 text-sm text-text-secondary">
                    ({franchise.code})
                  </span>
                </p>
              </div>

              <button
                onClick={() =>
                  window.confirm(
                    `Supprimer la franchise « ${franchise.name} » ?\n\n` +
                    "Cette action supprime ÉGALEMENT tous ses sites et leurs interventions."
                  ) && runDelete(() => deleteFranchise(franchise.id))
                }
                className="
                  px-4 py-2 rounded-lg

                  border border-border-base

                  hover:bg-surface-hover
                  transition
                "
              >
                Supprimer
              </button>
            </div>
          ))
        )}
      </section>

      {/* SITES */}
      <section className="space-y-2">
        <h2 className="text-lg font-semibold">
          Sites
          <span className="ml-2 text-sm font-normal text-text-secondary">
            la suppression d'un site supprime en cascade ses interventions
          </span>
        </h2>

        {sites.length === 0 ? (
          <div className="p-6 rounded-xl bg-surface-base border border-border-base">
            <p className="text-text-secondary">
              Aucun site pour le moment.
            </p>
          </div>
        ) : (
          sites.map(site => (
            <div
              key={site.id}
              className="
                flex items-center justify-between gap-4

                p-4 rounded-xl

                bg-surface-base
                border border-border-base
              "
            >
              <div>
                <p className="font-semibold">{site.name}</p>
              </div>

              <button
                onClick={() =>
                  window.confirm(
                    `Supprimer le site « ${site.name} » ?\n\n` +
                    "Cette action supprime ÉGALEMENT toutes ses interventions."
                  ) && runDelete(() => deleteSite(site.id))
                }
                className="
                  px-4 py-2 rounded-lg

                  border border-border-base

                  hover:bg-surface-hover
                  transition
                "
              >
                Supprimer
              </button>
            </div>
          ))
        )}
      </section>

      {/* INTERVENTIONS */}
      <section className="space-y-2">
        <h2 className="text-lg font-semibold">
          Interventions
          <span className="ml-2 text-sm font-normal text-text-secondary">
            suppression simple de la ligne
          </span>
        </h2>

        {interventions.length === 0 ? (
          <div className="p-6 rounded-xl bg-surface-base border border-border-base">
            <p className="text-text-secondary">
              Aucune intervention pour le moment.
            </p>
          </div>
        ) : (
          interventions.map(intervention => (
            <div
              key={intervention.id}
              className="
                flex items-center justify-between gap-4

                p-4 rounded-xl

                bg-surface-base
                border border-border-base
              "
            >
              <div>
                <p className="font-semibold">
                  Intervention #{intervention.id}
                </p>
                <p className="text-sm text-text-secondary">
                  {intervention.resolvedAt
                    ? "Résolue"
                    : "En attente"}
                </p>
              </div>

              <button
                onClick={() =>
                  window.confirm(
                    `Supprimer l'intervention #${intervention.id} ?`
                  ) && runDelete(() => deleteIntervention(intervention.id))
                }
                className="
                  px-4 py-2 rounded-lg

                  border border-border-base

                  hover:bg-surface-hover
                  transition
                "
              >
                Supprimer
              </button>
            </div>
          ))
        )}
      </section>
    </div>
  )
}