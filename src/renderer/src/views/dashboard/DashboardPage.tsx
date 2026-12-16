import { useAuthStore } from "../../store/auth.store"
import { useUIStore } from "../../store/ui.store"

export default function DashboardPage() {
  const setPage = useUIStore(s => s.setPage)
  const isAdmin = useAuthStore(s => s.isAdmin())

  // Cartes visibles par tout utilisateur connecté.
  const publicCards = [
    {
      title: "Interventions",
      description: "Superviser les tickets",
      action: () => setPage("home"),
    },
    {
      title: "Documentation",
      description: "Consulter les documents PDF",
      action: () => setPage("docs"),
    },
    {
      title: "Parcs informatiques",
      description: "Schéma du parc par franchise",
      action: () => setPage("park"),
    },
  ]

  // Cartes réservées aux administrateurs.
  const adminCards = [
    {
      title: "Gérer les utilisateurs",
      description: "Créer ou supprimer des comptes utilisateurs",
      action: () => setPage("users"),
    },
    {
      title: "Gestion des entrées",
      description:
        "Supprimer les franchises, sites et interventions (en cascade)",
      action: () => setPage("manage"),
    },
    {
      title: "Logs",
      description: "Voir l'activité système",
      action: () => setPage("logs"),
    },
  ]

  const cards = isAdmin ? [...adminCards, ...publicCards] : publicCards

  return (
    <div className="space-y-6">

      {/* HEADER */}
      <div>
        <h1 className="text-2xl font-semibold">
          Dashboard
        </h1>
        <p className="text-text-secondary">
          Vue globale et outils d'administration
        </p>
      </div>

      {/* GRID */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {cards.map((card, i) => (
          <button
            key={i}
            onClick={card.action}
            className="
              text-left p-5 rounded-xl

              bg-surface-base
              border border-border-base

              shadow-sm hover:shadow-lg
              hover:-translate-y-1 transform
              hover:bg-surface-hover

              transition
            "
          >
            <h2 className="text-lg font-semibold mb-1">
              {card.title}
            </h2>

            <p className="text-sm text-text-secondary">
              {card.description}
            </p>
          </button>
        ))}
      </div>

    </div>
  )
}