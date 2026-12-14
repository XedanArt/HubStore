import { app, ipcMain, type IpcMainInvokeEvent } from "electron"
import type { IpcResponse, Role, SessionUser } from "../shared/ipc.js"

// ========================
// AUTH SESSION (main process state only — never exposed raw)
// ========================

let session: SessionUser | null = null

export function getSession(): SessionUser | null {
  return session
}

export function setSession(user: SessionUser | null): void {
  session = user
}

// ========================
// ACCESS CONTROL
// ========================

/**
 * Access levels:
 *  - "public"  -> no session required (login)
 *  - "session" -> any authenticated user
 *  - "ADMIN"   -> admin only
 */
export type Access = "public" | "session" | Role

const ROLE_RANK: Record<Role, number> = { USER: 1, ADMIN: 2 }

function hasAccess(required: Access): boolean {
  if (required === "public") return true
  if (!session) return false
  if (required === "session") return true
  return ROLE_RANK[session.role] >= ROLE_RANK[required]
}

// Origins trusted during development (Vite dev server). In production the
// renderer is loaded from file:// only.
const TRUSTED_DEV_ORIGINS = ["http://localhost:5173", "http://127.0.0.1:5173"]

function isTrustedSender(event: IpcMainInvokeEvent): boolean {
  const url = event.senderFrame?.url ?? ""
  return url.startsWith("file://") || TRUSTED_DEV_ORIGINS.some((origin) => url.startsWith(origin))
}

/** Full error goes to the console; the renderer only gets details in dev builds. */
export function clientError(error: unknown): string {
  console.error("[ipc] handler error:", error)
  return app.isPackaged ? "Erreur interne" : String(error)
}

// ========================
// SECURE IPC WRAPPER
// ========================

/**
 * Registers an ipcMain.handle with sender validation + RBAC in one place.
 * Every channel MUST go through this wrapper.
 */
export function secureHandle(
  channel: string,
  access: Access,
  handler: (event: IpcMainInvokeEvent, ...args: any[]) => Promise<IpcResponse<unknown>>
): void {
  ipcMain.handle(channel, async (event, ...args) => {
    if (!isTrustedSender(event)) {
      console.error(`[ipc] untrusted sender on channel "${channel}":`, event.senderFrame?.url)
      return { success: false, error: "Requête non autorisée" }
    }

    if (!hasAccess(access)) {
      console.error(`[ipc] access denied on channel "${channel}" (requires "${access}")`)
      return { success: false, error: "Permissions insuffisantes" }
    }

    try {
      return await handler(event, ...args)
    } catch (error) {
      return { success: false, error: clientError(error) }
    }
  })
}