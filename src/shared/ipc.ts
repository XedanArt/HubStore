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
  /** Suppression d'une documentation (métadonnées + fichier disque). */
  DOC_DELETE: "doc:delete",

  /** Pièces jointes d'une intervention (screenshots jpeg/png). */
  ATTACHMENT_LIST: "attachment:list",
  ATTACHMENT_ADD: "attachment:add",
  ATTACHMENT_GET: "attachment:get",
  ATTACHMENT_DELETE: "attachment:delete",

  /** Configurations de parc informatique nommées (une franchise peut en
   *  posséder plusieurs). */
  PARK_CONFIG_LIST: "park:config:list",
  PARK_CONFIG_CREATE: "park:config:create",
  PARK_CONFIG_UPDATE: "park:config:update",
  PARK_CONFIG_DELETE: "park:config:delete",

  /** Parc informatique (schéma type « plan de travail », par configuration). */
  PARK_LIST: "park:list",
  PARK_CREATE: "park:create",
  PARK_UPDATE: "park:update",
  PARK_DELETE: "park:delete",

  /** Journal d'activité (Logs système, lecture réservée ADMIN). */
  LOG_LIST: "log:list",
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

/**
 * Ajout d'une pièce jointe (screenshot jpeg/png) à une intervention.
 * `content` est un ArrayBuffer brut (structured clone de l'IPC).
 */
export type AddAttachmentPayload = {
  interventionId: number
  mime: "image/jpeg" | "image/png"
  /** Nom original du fichier (informatif ; le disque utilise att-{id}.{ext}). */
  originalName: string
  content: ArrayBuffer
}

/** Création d'une configuration de parc informatique (nommée). */
export type CreateParkConfigPayload = {
  franchiseId: number
  name: string
}

/** Renommage d'une configuration de parc. */
export type UpdateParkConfigPayload = { name: string }

/** Création d'un appareil du parc informatique (rattaché à une config). */
export type CreateParkDevicePayload = {
  configId: number
  type: string
  label: string
  brand?: string | null
  model?: string | null
  serialNumber?: string | null
  notes?: string | null
  x?: number
  y?: number
}

/** Mise à jour partielle d'un appareil du parc (position, description…). */
export type UpdateParkDevicePayload = Partial<{
  type: string
  label: string
  brand: string | null
  model: string | null
  serialNumber: string | null
  notes: string | null
  x: number
  y: number
}>

// ========================
// ROW TYPES (data returned by DB handlers)
// Note: date fields are typed as string; Electron structured-clones
// Prisma DateTime values into the renderer as-is.
// ========================

export type UserRow = SessionUser

// ========================
// LOGS SYSTÈME (journal d'activité, ADMIN)
// ========================

/** Catégorie métier d'un log (sert aussi de filtre dans l'UI). */
export type LogCategory = "AUTH" | "USER" | "ENTREE" | "PARC" | "DOC" | "PIECE"

/** Une entrée du journal d'activité. */
export type LogRow = {
  id: number
  createdAt: string
  category: LogCategory
  action: string
  message: string
  username: string
}

/** Filtres de consultation du journal. */
export type LogFilters = {
  category?: LogCategory
  search?: string
  take?: number
  skip?: number
}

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

export type AttachmentRow = {
  id: number
  mime: string
  size: number
  createdAt: string
  interventionId: number
}

export type ParkConfigRow = {
  id: number
  name: string
  /** Nombre d'appareils du plan (affiché dans la liste). */
  deviceCount: number
  createdAt: string
  updatedAt: string
  franchiseId: number
}

export type ParkDeviceRow = {
  id: number
  type: string
  label: string
  brand: string | null
  model: string | null
  serialNumber: string | null
  notes: string | null
  x: number
  y: number
  createdAt: string
  configId: number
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
    /** Suppression d'une documentation (métadonnées + fichier disque). */
    deleteDocument: (id: number) => Promise<IpcResponse<null>>
  }
  attachments: {
    /** Métadonnées des pièces jointes d'une intervention. */
    list: (interventionId: number) => Promise<IpcResponse<AttachmentRow[]>>
    add: (data: AddAttachmentPayload) => Promise<IpcResponse<AttachmentRow>>
    /** Retourne le contenu binaire de la pièce jointe (ArrayBuffer). */
    get: (id: number) => Promise<IpcResponse<ArrayBuffer>>
    delete: (id: number) => Promise<IpcResponse<null>>
  }
  park: {
    /** Configurations de parc d'une franchise (donnée : { id: franchiseId }). */
    listConfigs: (franchiseId: number) => Promise<IpcResponse<ParkConfigRow[]>>
    createConfig: (data: CreateParkConfigPayload) => Promise<IpcResponse<ParkConfigRow>>
    /** Renommage d'une configuration. */
    updateConfig: (id: number, data: UpdateParkConfigPayload) => Promise<IpcResponse<ParkConfigRow>>
    /** Suppression d'une configuration et de ses appareils (cascade). */
    deleteConfig: (id: number) => Promise<IpcResponse<null>>
    /** Appareils d'une configuration (donnée : { id: configId }). */
    list: (configId: number) => Promise<IpcResponse<ParkDeviceRow[]>>
    create: (data: CreateParkDevicePayload) => Promise<IpcResponse<ParkDeviceRow>>
    update: (id: number, data: UpdateParkDevicePayload) => Promise<IpcResponse<ParkDeviceRow>>
    delete: (id: number) => Promise<IpcResponse<null>>
  }
  logs: {
    /** Journal d'activité (ADMIN) : filtres catégorie/recherche + pagination. */
    list: (filters?: LogFilters) => Promise<IpcResponse<{ logs: LogRow[]; total: number }>>
  }
}