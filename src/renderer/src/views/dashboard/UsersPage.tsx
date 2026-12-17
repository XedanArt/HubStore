import { useEffect, useState } from "react"
import type { Role } from "../../../../shared/ipc"
import { useAuthStore } from "../../store/auth.store"
import { useUserStore } from "../../store/user.store"
import BackToDashboard from "../../components/BackToDashboard"

export default function UsersPage() {
  const { users, loadUsers, createUser, deleteUser } = useUserStore()
  const currentUser = useAuthStore(s => s.user)

  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [role, setRole] = useState<Role>("USER")
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    loadUsers().catch(err =>
      setError(err instanceof Error ? err.message : String(err))
    )
  }, [loadUsers])

  const handleCreate = async (event: React.FormEvent) => {
    event.preventDefault()
    setError(null)

    if (!username.trim() || !password.trim()) {
      setError("Le nom d'utilisateur et le mot de passe sont obligatoires.")
      return
    }

    setSaving(true)
    try {
      await createUser({
        username: username.trim(),
        password,
        role,
      })
      setUsername("")
      setPassword("")
      setRole("USER")
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: number, name: string) => {
    if (!window.confirm(`Supprimer l'utilisateur « ${name} » ?`)) return

    setError(null)
    try {
      await deleteUser(id)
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
            Gérer les utilisateurs
          </h1>
          <p className="text-text-secondary">
            Créer ou supprimer des comptes utilisateurs (réservé aux administrateurs)
          </p>
        </div>
      </div>

      {/* ERREUR */}
      {error && (
        <div className="p-4 rounded-xl border border-border-base bg-surface-base text-text-secondary">
          {error}
        </div>
      )}

      {/* FORMULAIRE DE CRÉATION */}
      <form
        onSubmit={handleCreate}
        className="
          p-6 rounded-xl space-y-4

          bg-surface-base
          border border-border-base
          backdrop-blur-xl
          [html.theme-dark_&]:backdrop-blur-none
        "
      >
        <h2 className="text-lg font-semibold">
          Créer un utilisateur
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-1">
            <label className="text-sm text-text-secondary">
              Nom d'utilisateur
            </label>
            <input
              type="text"
              value={username}
              onChange={e => setUsername(e.target.value)}
              className="
                w-full px-3 py-2 rounded-lg

                bg-transparent
                border border-border-base
              "
            />
          </div>

          <div className="space-y-1">
            <label className="text-sm text-text-secondary">
              Mot de passe
            </label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              className="
                w-full px-3 py-2 rounded-lg

                bg-transparent
                border border-border-base
              "
            />
          </div>

          <div className="space-y-1">
            <label className="text-sm text-text-secondary">
              Rôle
            </label>
            <select
              value={role}
              onChange={e => setRole(e.target.value as Role)}
              className="
                w-full px-3 py-2 rounded-lg

                bg-transparent
                border border-border-base
              "
            >
              <option value="USER">USER</option>
              <option value="ADMIN">ADMIN</option>
            </select>
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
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
          {saving ? "Création…" : "+ Créer l'utilisateur"}
        </button>
      </form>

      {/* LISTE */}
      <div className="space-y-2">
        {users.length === 0 ? (
          <div className="p-6 rounded-xl bg-surface-base border border-border-base">
            <p className="text-text-secondary">
              Aucun utilisateur pour le moment.
            </p>
          </div>
        ) : (
          users.map(user => (
            <div
              key={user.id}
              className="
                flex items-center justify-between gap-4

                p-4 rounded-xl

                bg-surface-base
                border border-border-base
              "
            >
              <div>
                <p className="font-semibold">
                  {user.username}
                  {user.id === currentUser?.id && (
                    <span className="text-sm text-text-secondary"> (vous)</span>
                  )}
                </p>
                <p className="text-sm text-text-secondary">
                  Rôle : {user.role}
                </p>
              </div>

              <button
                onClick={() => handleDelete(user.id, user.username)}
                disabled={user.id === currentUser?.id}
                title={
                  user.id === currentUser?.id
                    ? "Impossible de supprimer votre propre compte ici"
                    : undefined
                }
                className="
                  px-4 py-2 rounded-lg

                  border border-border-base

                  hover:bg-surface-hover
                  transition
                  disabled:opacity-40 disabled:cursor-not-allowed
                  disabled:hover:bg-transparent
                "
              >
                Supprimer
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  )
}