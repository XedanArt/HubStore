/**
 * Shared IPC contract — single source of truth.
 *
 * Imported by:
 *  - src/main (security.ts, ipc/*.ts)
 *  - src/preload/preload.ts
 *  - src/renderer (window typing, services, stores)
 */

// ========================
// COMMON TYPES
// ========================

export type Role = "ADMIN" | "USER"

/** User object safe to expose to the renderer. Never contains the password hash. */
export type SessionUser = {
  id: number
  username: string
  role: Role
}

export type IpcResponse<T = unknown> = {
  success: boolean
  data?: T
  error?: string
}

// ========================
// CHANNEL NAMES
// ========================

export const CHANNELS = {
  AUTH_LOGIN: "auth:login",
  AUTH_LOGOUT: "auth:logout",
  AUTH_SESSION: "auth:session",

  USER_GET_ALL: "user:getAll",
  USER_CREATE: "user:create",
  USER_DELETE: "user:delete",

  FRANCHISE_GET_ALL: "franchise:getAll",
  FRANCHISE_CREATE: "franchise:create",

  SITE_GET_ALL: "site:getAll",
  SITE_CREATE: "site:create",

  INTERVENTION_GET_ALL: "intervention:getAll",
  INTERVENTION_CREATE: "intervention:create",
  INTERVENTION_UPDATE: "intervention:update",
} as const

export type ChannelName = (typeof CHANNELS)[keyof typeof CHANNELS]

// ========================
// PAYLOADS
// ========================

export type LoginPayload = { username: string; password: string }
export type CreateUserPayload = { username: string; password: string; role: Role }
export type CreateFranchisePayload = { name: string; code: string }
export type CreateSitePayload = {
  name: string
  franchiseId: number
  phone?: string | null
  description?: string | null
}
export type InterventionCreatePayload = {
  siteId: number
  title: string
  description?: string | null
  date: string
  resolvedAt?: string | null
  createdById?: number | null
}
export type InterventionUpdatePayload = Partial<InterventionCreatePayload>

// ========================
// ROW TYPES (data returned by DB handlers)
// Note: date fields are typed as string; Electron structured-clones
// Prisma DateTime values into the renderer as-is.
// ========================

export type UserRow = SessionUser

export type FranchiseRow = {
  id: number
  name: string
  code: string
  /** franchise:getAll always includes sites (create responses omit it — treat as empty). */
  sites: SiteRow[]
}

export type SiteRow = {
  id: number
  name: string
  phone: string | null
  description: string | null
  franchiseId: number
  franchise?: FranchiseRow
}

export type InterventionRow = {
  id: number
  ticketNumber: number
  ticketCode: string
  title: string
  description: string | null
  date: string
  resolvedAt: string | null
  siteId: number
  site?: SiteRow
  createdById: number | null
  createdBy?: SessionUser | null
}

// ========================
// RENDERER API SHAPE (window.hubstore)
// ========================

export type HubstoreApi = {
  db: {
    getFranchises: () => Promise<IpcResponse<FranchiseRow[]>>
    createFranchise: (data: CreateFranchisePayload) => Promise<IpcResponse<FranchiseRow>>
    getSites: () => Promise<IpcResponse<SiteRow[]>>
    createSite: (data: CreateSitePayload) => Promise<IpcResponse<SiteRow>>
    getInterventions: () => Promise<IpcResponse<InterventionRow[]>>
    createIntervention: (data: InterventionCreatePayload) => Promise<IpcResponse<InterventionRow>>
    updateIntervention: (id: number, data: InterventionUpdatePayload) => Promise<IpcResponse<InterventionRow>>
  }
  auth: {
    login: (data: LoginPayload) => Promise<IpcResponse<SessionUser>>
    logout: () => Promise<IpcResponse<null>>
    session: () => Promise<IpcResponse<SessionUser>>
  }
  user: {
    getUsers: () => Promise<IpcResponse<UserRow[]>>
    createUser: (data: CreateUserPayload) => Promise<IpcResponse<UserRow>>
    deleteUser: (id: number) => Promise<IpcResponse<null>>
  }
}