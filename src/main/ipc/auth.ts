import bcrypt from "bcryptjs"
import { getPrisma } from "../database.js"
import { secureHandle, setSession, getSession, clientError } from "../security.js"
import { recordLog } from "./logs.js"
import {
  CHANNELS,
  type LoginPayload,
  type Role,
  type SessionUser,
} from "../../shared/ipc.js"

export function registerAuthHandlers() {
  secureHandle(CHANNELS.AUTH_LOGIN, "public", async (_event, payload: LoginPayload) => {
    try {
      // Only fetch the fields we need — the hash never leaves the main process.
      const user = await getPrisma().user.findUnique({
        where: { username: payload.username },
        select: { id: true, username: true, role: true, password: true },
      })

      if (!user) {
        // Journalisation avant de répondre : même message pour l'utilisateur
        // (pas d'énumération de comptes possible côté UI).
        recordLog(
          "AUTH",
          "LOGIN_FAILED",
          `Échec de connexion : identifiant « ${String(payload?.username ?? "").slice(0, 100)} » inconnu`,
          String(payload?.username ?? "").slice(0, 100) || undefined
        )
        return { success: false, error: "Identifiants incorrects" }
      }

      const match = await bcrypt.compare(payload.password, user.password)

      if (!match) {
        recordLog(
          "AUTH",
          "LOGIN_FAILED",
          `Échec de connexion : mot de passe incorrect pour « ${user.username} »`,
          user.username
        )
        return { success: false, error: "Identifiants incorrects" }
      }

      const sessionUser: SessionUser = {
        id: user.id,
        username: user.username,
        role: user.role as Role,
      }

      setSession(sessionUser)
      recordLog("AUTH", "LOGIN", `Connexion réussie (rôle ${sessionUser.role})`, sessionUser.username)

      return { success: true, data: sessionUser }
    } catch (error) {
      return { success: false, error: clientError(error) }
    }
  })

  secureHandle(CHANNELS.AUTH_LOGOUT, "public", async () => {
    // Récupérer l'identité AVANT de vider la session, pour le journal.
    const previous = getSession()
    setSession(null)
    recordLog("AUTH", "LOGOUT", "Déconnexion", previous?.username)
    return { success: true, data: null }
  })

  secureHandle(CHANNELS.AUTH_SESSION, "public", async () => {
    const session = getSession()
    if (!session) {
      return { success: false, error: "Aucune session active" }
    }
    return { success: true, data: session }
  })
}