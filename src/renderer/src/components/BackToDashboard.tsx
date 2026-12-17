import { useUIStore } from "../store/ui.store"

/**
 * Bouton « ← Retour » commun à toutes les vues du dashboard.
 * Ramène vers la vue « Dashboard » (même style que les boutons
 * retour des formulaires de création d'entrée).
 */
export default function BackToDashboard() {
  const setPage = useUIStore(s => s.setPage)

  return (
    <button
      onClick={() => setPage("dashboard")}
      className="btn-secondary"
      title="Retour au Dashboard"
    >
      ← Retour
    </button>
  )
}