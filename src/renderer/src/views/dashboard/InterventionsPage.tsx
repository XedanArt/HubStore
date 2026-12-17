import BackToDashboard from "../../components/BackToDashboard"

export default function InterventionsPage() {
  return (
    <div
      className="
        p-6 rounded-xl
        bg-surface-base
        border border-border-base
        backdrop-blur-xl
        [html.theme-dark_&]:backdrop-blur-none
      "
    >
      <div className="flex items-center gap-4 mb-4">
        <BackToDashboard />
        <h1 className="text-2xl font-semibold">
          Gestion des interventions
        </h1>
      </div>

      <p className="text-text-secondary mb-4">
        Modifier, supprimer ou changer l’état des interventions.
      </p>

      <div className="text-text-secondary opacity-60">
        (Module à implémenter)
      </div>
    </div>
  )
}
