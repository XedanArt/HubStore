import { app, BrowserWindow, shell } from "electron"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { registerDbHandlers } from "./ipc/dbhandlers.js"
import { registerAuthHandlers } from "./ipc/auth.js"
import { registerDocsHandlers } from "./ipc/docs.js"
import { registerAttachmentHandlers } from "./ipc/attachments.js"
import { registerParkHandlers } from "./ipc/park.js"
import { registerLogHandlers } from "./ipc/logs.js"
import { initDatabase } from "./database.js"

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

let mainWindow: BrowserWindow | null = null

function isExternalUrl(url: string): boolean {
  return /^https?:\/\//i.test(url)
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    webPreferences: {
      preload: path.resolve(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      // DevTools only in development builds, never in production.
      devTools: !app.isPackaged,
    },
  })

  mainWindow = win

  // Block popups / new windows. External links open in the system browser.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (isExternalUrl(url)) {
      void shell.openExternal(url)
    }
    return { action: "deny" }
  })

  // Prevent the app window from navigating away to remote content.
  win.webContents.on("will-navigate", (event, url) => {
    if (!url.startsWith("file://")) {
      event.preventDefault()
      if (isExternalUrl(url)) {
        void shell.openExternal(url)
      }
    }
  })

  win.loadFile(path.join(__dirname, "renderer/index.html"))

  win.on("closed", () => {
    if (mainWindow === win) {
      mainWindow = null
    }
  })
}

async function bootstrap() {
  await initDatabase()

  registerDbHandlers()
  registerAuthHandlers()
  registerDocsHandlers()
  registerAttachmentHandlers()
  registerParkHandlers()
  registerLogHandlers()

  createWindow()

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
}

// Single instance lock: prevents multiple app instances sharing the same SQLite DB.
const gotTheLock = app.requestSingleInstanceLock()

if (!gotTheLock) {
  app.quit()
} else {
  app.on("second-instance", () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore()
      mainWindow.focus()
    }
  })

  app.whenReady().then(bootstrap)
}

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit()
  }
})