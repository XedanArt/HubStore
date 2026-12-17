import { contextBridge, ipcRenderer } from "electron"
import {
  CHANNELS,
  type AddAttachmentPayload,
  type AddDocumentPayload,
  type AttachmentRow,
  type CreateParkConfigPayload,
  type CreateParkDevicePayload,
  type CreateUserPayload,
  type CreateFranchisePayload,
  type CreateSitePayload,
  type DocumentRow,
  type FranchiseRow,
  type HubstoreApi,
  type IpcResponse,
  type LogFilters,
  type LogRow,
  type InterventionCreatePayload,
  type InterventionUpdatePayload,
  type InterventionRow,
  type LoginPayload,
  type ParkConfigRow,
  type ParkDeviceRow,
  type SessionUser,
  type SiteRow,
  type UpdateParkConfigPayload,
  type UpdateParkDevicePayload,
  type UserRow,
} from "../shared/ipc.js"

function safeInvoke<T>(channel: string, payload?: unknown): Promise<IpcResponse<T>> {
  return ipcRenderer.invoke(channel, payload)
}

// ========================
// DATABASE API
// ========================
const dbApi = {
  getFranchises: () => safeInvoke<FranchiseRow[]>(CHANNELS.FRANCHISE_GET_ALL),

  createFranchise: (data: CreateFranchisePayload) =>
    safeInvoke<FranchiseRow>(CHANNELS.FRANCHISE_CREATE, data),

  getSites: () => safeInvoke<SiteRow[]>(CHANNELS.SITE_GET_ALL),

  createSite: (data: CreateSitePayload) =>
    safeInvoke<SiteRow>(CHANNELS.SITE_CREATE, data),

  getInterventions: () => safeInvoke<InterventionRow[]>(CHANNELS.INTERVENTION_GET_ALL),

  createIntervention: (data: InterventionCreatePayload) =>
    safeInvoke<InterventionRow>(CHANNELS.INTERVENTION_CREATE, data),

  updateIntervention: (id: number, data: InterventionUpdatePayload) =>
    safeInvoke<InterventionRow>(CHANNELS.INTERVENTION_UPDATE, { id, data }),

  // Suppressions (ADMIN only côté main) — cascade gérée en transaction.
  deleteFranchise: (id: number) => safeInvoke<null>(CHANNELS.FRANCHISE_DELETE, id),

  deleteSite: (id: number) => safeInvoke<null>(CHANNELS.SITE_DELETE, id),

  deleteIntervention: (id: number) => safeInvoke<null>(CHANNELS.INTERVENTION_DELETE, id),
}

// ========================
// AUTH API
// ========================
const authApi = {
  login: (data: LoginPayload) => safeInvoke<SessionUser>(CHANNELS.AUTH_LOGIN, data),
  logout: () => safeInvoke<null>(CHANNELS.AUTH_LOGOUT),
  session: () => safeInvoke<SessionUser>(CHANNELS.AUTH_SESSION),
}

// ========================
// USERS API
// ========================
const userApi = {
  getUsers: () => safeInvoke<UserRow[]>(CHANNELS.USER_GET_ALL),

  createUser: (data: CreateUserPayload) => safeInvoke<UserRow>(CHANNELS.USER_CREATE, data),

  deleteUser: (id: number) => safeInvoke<null>(CHANNELS.USER_DELETE, id),
}

// ========================
// DOCS API (documentation PDF)
// ========================
const docsApi = {
  getDocuments: () => safeInvoke<DocumentRow[]>(CHANNELS.DOC_LIST),

  addDocument: (data: AddDocumentPayload) => safeInvoke<DocumentRow>(CHANNELS.DOC_ADD, data),

  getDocument: (id: number) => safeInvoke<ArrayBuffer>(CHANNELS.DOC_GET, id),

  deleteDocument: (id: number) => safeInvoke<null>(CHANNELS.DOC_DELETE, id),
}

// ========================
// ATTACHMENTS API (pièces jointes jpeg/png des interventions)
// ========================
const attachmentsApi = {
  list: (interventionId: number) => safeInvoke<AttachmentRow[]>(CHANNELS.ATTACHMENT_LIST, interventionId),

  add: (data: AddAttachmentPayload) => safeInvoke<AttachmentRow>(CHANNELS.ATTACHMENT_ADD, data),

  get: (id: number) => safeInvoke<ArrayBuffer>(CHANNELS.ATTACHMENT_GET, id),

  delete: (id: number) => safeInvoke<null>(CHANNELS.ATTACHMENT_DELETE, id),
}

// ========================
// PARK API (configurations de parc par franchise)
// ========================
const parkApi = {
  // Configurations nommées d'une franchise.
  listConfigs: (franchiseId: number) =>
    safeInvoke<ParkConfigRow[]>(CHANNELS.PARK_CONFIG_LIST, franchiseId),

  createConfig: (data: CreateParkConfigPayload) =>
    safeInvoke<ParkConfigRow>(CHANNELS.PARK_CONFIG_CREATE, data),

  /** Renommage d'une configuration. */
  updateConfig: (id: number, data: UpdateParkConfigPayload) =>
    safeInvoke<ParkConfigRow>(CHANNELS.PARK_CONFIG_UPDATE, { id, data }),

  /** Suppression d'une configuration et de ses appareils. */
  deleteConfig: (id: number) => safeInvoke<null>(CHANNELS.PARK_CONFIG_DELETE, id),

  // Appareils d'une configuration.
  list: (configId: number) => safeInvoke<ParkDeviceRow[]>(CHANNELS.PARK_LIST, configId),

  create: (data: CreateParkDevicePayload) => safeInvoke<ParkDeviceRow>(CHANNELS.PARK_CREATE, data),

  update: (id: number, data: UpdateParkDevicePayload) =>
    safeInvoke<ParkDeviceRow>(CHANNELS.PARK_UPDATE, { id, data }),

  delete: (id: number) => safeInvoke<null>(CHANNELS.PARK_DELETE, id),
}

// ========================
// LOGS API (journal système, ADMIN)
// ========================
const logsApi = {
  list: (filters?: LogFilters) =>
    safeInvoke<{ logs: LogRow[]; total: number }>(CHANNELS.LOG_LIST, filters),
}

// ========================
// EXPOSE API (typed by the shared contract)
// ========================
const api: HubstoreApi = {
  db: dbApi,
  auth: authApi,
  user: userApi,
  docs: docsApi,
  attachments: attachmentsApi,
  park: parkApi,
  logs: logsApi,
}

contextBridge.exposeInMainWorld("hubstore", api)