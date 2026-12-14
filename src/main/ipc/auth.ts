import bcrypt from "bcryptjs"
import { getPrisma } from "../database.js"
import { secureHandle, setSession, getSession, clientError } from "../security.js"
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
        return { success: false, error: "Identifiants incorrects" }
      }

      const match = await bcrypt.compare(payload.password, user.password)

      if (!match) {
        return { success: false, error: "Identifiants incorrects" }
      }

      const sessionUser: SessionUser = {
        id: user.id,
        username: user.username,
        role: user.role as Role,
      }

      setSession(sessionUser)

      return { success: true, data: sessionUser }
    } catch (error) {
      return { success: false, error: clientError(error) }
    }
  })

  secureHandle(CHANNELS.AUTH_LOGOUT, "public", async () => {
    setSession(null)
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