import { contextBridge, ipcRenderer } from "electron"
import {
  CHANNELS,
  type AddDocumentPayload,
  type CreateUserPayload,
  type CreateFranchisePayload,
  type CreateSitePayload,
  type DocumentRow,
  type FranchiseRow,
  type HubstoreApi,
  type IpcResponse,
  type InterventionCreatePayload,
  type InterventionUpdatePayload,
  type InterventionRow,
  type LoginPayload,
  type SessionUser,
  type SiteRow,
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
}

// ========================
// EXPOSE API (typed by the shared contract)
// ========================
const api: HubstoreApi = {
  db: dbApi,
  auth: authApi,
  user: userApi,
  docs: docsApi,
}

contextBridge.exposeInMainWorld("hubstore", api)