import type { HubstoreApi } from "../../shared/ipc"

declare global {
  interface Window {
    hubstore: HubstoreApi
  }
}

export {}