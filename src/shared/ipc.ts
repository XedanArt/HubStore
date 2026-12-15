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
  /** ADMIN — suppression en cascade (sites + interventions rattachés). */
  FRANCHISE_DELETE: "franchise:delete",

  SITE_GET_ALL: "site:getAll",
  SITE_CREATE: "site:create",
  /** ADMIN — suppression en cascade (interventions rattachées). */
  SITE_DELETE: "site:delete",

  INTERVENTION_GET_ALL: "intervention:getAll",
  INTERVENTION_CREATE: "intervention:create",
  INTERVENTION_UPDATE: "intervention:update",
  /** ADMIN — suppression d'une intervention. */
  INTERVENTION_DELETE: "intervention:delete",

  DOC_LIST: "doc:list",
  DOC_ADD: "doc:add",
  DOC_GET: "doc:get",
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

/**
 * Ajout d'une documentation (PDF).
 * `content` est un ArrayBuffer brut (lecture du fichier côté renderer,
 * transfer par structured clone de l'IPC).
 */
export type AddDocumentPayload = {
  title: string
  /** Nom original du fichier (informatif ; le disque utilise doc-{id}.pdf). */
  originalName: string
  content: ArrayBuffer
}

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

export type DocumentRow = {
  id: number
  title: string
  /** Nom original du fichier déposé par l'utilisateur (informatif). */
  originalName: string
  /** Taille en octets. */
  size: number
  createdAt: string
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
    /** ADMIN — suppression en cascade des sites + interventions de la franchise. */
    deleteFranchise: (id: number) => Promise<IpcResponse<null>>
    /** ADMIN — suppression en cascade des interventions du site. */
    deleteSite: (id: number) => Promise<IpcResponse<null>>
    /** ADMIN — suppression simple. */
    deleteIntervention: (id: number) => Promise<IpcResponse<null>>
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
  docs: {
    getDocuments: () => Promise<IpcResponse<DocumentRow[]>>
    addDocument: (data: AddDocumentPayload) => Promise<IpcResponse<DocumentRow>>
    /** Retourne le contenu binaire du PDF (ArrayBuffer) pour affichage dans une iframe. */
    getDocument: (id: number) => Promise<IpcResponse<ArrayBuffer>>
  }
}