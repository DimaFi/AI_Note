import { app, BrowserWindow, dialog, ipcMain, shell } from "electron";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import {
  Attachment,
  Contact,
  EmbeddingService,
  NoteService,
  SearchMode,
  SearchService,
  ShareResourceType,
  SyncCursor,
  SyncEngine,
  createId
} from "@ai-note/core";
import { SQLiteStorageProvider } from "@ai-note/storage-sqlite";
import { OpenAICompatibleProvider } from "@ai-note/ai-openai-compatible";
import { ServerSyncProvider } from "@ai-note/sync-server";
import { LocalOnlySyncProvider } from "@ai-note/sync-local";
import { PublicLinkSharingProvider } from "@ai-note/sharing-public-link";
import { DesktopApp } from "./app.js";

interface AppStorageConfig {
  dbPath?: string;
  attachmentsPath?: string;
}

interface AppSyncConfig {
  mode?: "local" | "server";
  baseUrl?: string;
  shareBaseUrl?: string;
  apiKey?: string;
  autoSync?: boolean;
  intervalSec?: number;
}

interface AppAIConfig {
  baseUrl?: string;
  model?: string;
  apiKey?: string;
}

interface AppConfig {
  deviceId: string;
  currentWorkspaceId?: string;
  syncCursor?: string;
  storage?: AppStorageConfig;
  sync?: AppSyncConfig;
  ai?: AppAIConfig;
}

const CONFIG_DIR = path.join(process.cwd(), ".ai-note");
const CONFIG_PATH = path.join(CONFIG_DIR, "config.json");

let appInstance: DesktopApp | null = null;
let currentWorkspaceId: string | undefined;
let config: AppConfig | null = null;
let publicBaseUrl = "http://localhost:4242";
let syncTimer: NodeJS.Timeout | null = null;
let syncInProgress = false;

function loadConfig(): AppConfig {
  if (fs.existsSync(CONFIG_PATH)) {
    try {
      const data = fs.readFileSync(CONFIG_PATH, "utf8");
      return JSON.parse(data) as AppConfig;
    } catch {
      return { deviceId: createId() };
    }
  }
  return { deviceId: createId() };
}

function saveConfig(nextConfig: AppConfig): void {
  if (!fs.existsSync(CONFIG_DIR)) {
    fs.mkdirSync(CONFIG_DIR, { recursive: true });
  }
  fs.writeFileSync(CONFIG_PATH, JSON.stringify(nextConfig, null, 2));
}

function guessAttachmentType(filePath: string): { type: "image" | "file"; mimeType?: string } {
  const ext = path.extname(filePath).toLowerCase();
  const imageTypes: Record<string, string> = {
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".gif": "image/gif",
    ".webp": "image/webp",
    ".bmp": "image/bmp",
    ".svg": "image/svg+xml"
  };
  if (imageTypes[ext]) {
    return { type: "image", mimeType: imageTypes[ext] };
  }
  return { type: "file" };
}

async function createApp(): Promise<DesktopApp> {
  config = loadConfig();
  const deviceId = process.env.DEVICE_ID ?? config.deviceId;
  if (deviceId !== config.deviceId) {
    config.deviceId = deviceId;
  }

  const dbPath =
    process.env.DB_PATH ??
    config.storage?.dbPath ??
    path.join(process.cwd(), "ai-note.db");
  const attachmentsPath =
    process.env.ATTACHMENTS_PATH ??
    config.storage?.attachmentsPath ??
    path.join(process.cwd(), "attachments");
  const storage = new SQLiteStorageProvider({ dbPath, attachmentsPath });

  const aiBaseUrl = process.env.AI_BASE_URL ?? config.ai?.baseUrl ?? "http://localhost:1234";
  const aiModel = process.env.AI_MODEL ?? config.ai?.model ?? "text-embedding-3-small";
  const aiApiKey = process.env.AI_API_KEY ?? config.ai?.apiKey;
  const aiProvider = new OpenAICompatibleProvider({
    baseUrl: aiBaseUrl,
    apiKey: aiApiKey,
    model: aiModel
  });

  const syncMode = (process.env.SYNC_MODE ?? config.sync?.mode ?? "server") as "local" | "server";
  const syncBaseUrl = process.env.SYNC_BASE_URL ?? config.sync?.baseUrl ?? "http://localhost:4242";
  const syncApiKey = process.env.SYNC_API_KEY ?? config.sync?.apiKey;
  const syncProvider =
    syncMode === "local"
      ? new LocalOnlySyncProvider()
      : new ServerSyncProvider({ baseUrl: syncBaseUrl, deviceId, apiKey: syncApiKey });

  publicBaseUrl = process.env.SHARE_BASE_URL ?? config.sync?.shareBaseUrl ?? syncBaseUrl;
  const shareApiKey = process.env.SHARE_API_KEY ?? syncApiKey;
  const sharingProvider = new PublicLinkSharingProvider({
    baseUrl: publicBaseUrl,
    apiKey: shareApiKey
  });

  const searchService = new SearchService(storage, aiProvider);
  const noteService = new NoteService(storage, deviceId);
  const embeddingService = new EmbeddingService(storage, aiProvider);
  const syncEngine = new SyncEngine(storage, syncProvider);

  const appShell = new DesktopApp(
    storage,
    noteService,
    searchService,
    syncEngine,
    embeddingService,
    sharingProvider
  );

  await appShell.init();
  const workspace = await appShell.ensureWorkspace(config.currentWorkspaceId);
  currentWorkspaceId = workspace.id;
  config.currentWorkspaceId = workspace.id;
  saveConfig(config);

  return appShell;
}

async function runSync(appShell: DesktopApp): Promise<SyncCursor | null> {
  if (!config || syncInProgress) {
    return null;
  }
  syncInProgress = true;
  try {
    const cursor = config.syncCursor ? { value: config.syncCursor } : undefined;
    const nextCursor = await appShell.sync(cursor);
    config.syncCursor = nextCursor.value;
    saveConfig(config);
    return nextCursor;
  } catch {
    return null;
  } finally {
    syncInProgress = false;
  }
}

function scheduleAutoSync(appShell: DesktopApp): void {
  if (syncTimer) {
    clearInterval(syncTimer);
    syncTimer = null;
  }
  const enabled = config?.sync?.autoSync ?? true;
  const intervalSec = config?.sync?.intervalSec ?? 30;
  if (!enabled) {
    return;
  }
  syncTimer = setInterval(() => {
    runSync(appShell).catch(() => undefined);
  }, Math.max(10, intervalSec) * 1000);
}

function registerIpc(appShell: DesktopApp): void {
  ipcMain.handle("app:init", async () => {
    const workspace = await appShell.ensureWorkspace(currentWorkspaceId);
    currentWorkspaceId = workspace.id;
    if (config) {
      config.currentWorkspaceId = workspace.id;
      saveConfig(config);
    }
    return {
      workspace,
      workspaces: await appShell.listWorkspaces(),
      tree: await appShell.listTree(),
      aiAvailable: await appShell.aiAvailable(),
      publicBaseUrl
    };
  });

  ipcMain.handle("workspace:list", async () => appShell.listWorkspaces());
  ipcMain.handle("workspace:create", async (_event, payload: { name: string; parentId?: string | null }) => {
    const workspace = await appShell.createWorkspace(payload.name, payload.parentId);
    currentWorkspaceId = workspace.id;
    if (config) {
      config.currentWorkspaceId = workspace.id;
      saveConfig(config);
    }
    return workspace;
  });
  ipcMain.handle("workspace:use", async (_event, payload: { id: string }) => {
    const workspace = await appShell.ensureWorkspace(payload.id);
    currentWorkspaceId = workspace.id;
    if (config) {
      config.currentWorkspaceId = workspace.id;
      saveConfig(config);
    }
    return workspace;
  });

  ipcMain.handle("tree:list", async (_event, payload: { workspaceId?: string } = {}) => {
    return appShell.listTree(payload.workspaceId);
  });

  ipcMain.handle("notebook:create", async (_event, payload: { title: string; parentId?: string | null }) => {
    if (!currentWorkspaceId) {
      throw new Error("Workspace not selected");
    }
    return appShell.createNotebook(currentWorkspaceId, payload.title, payload.parentId);
  });

  ipcMain.handle("page:create", async (_event, payload: { notebookId: string; title: string }) => {
    return appShell.createPage(payload.notebookId, payload.title);
  });
  ipcMain.handle("page:get", async (_event, payload: { id: string }) => {
    return appShell.openPage(payload.id);
  });
  ipcMain.handle("page:save", async (_event, payload: { page: any }) => {
    await appShell.savePage(payload.page);
    return true;
  });
  ipcMain.handle("page:delete", async (_event, payload: { id: string }) => {
    await appShell.deletePage(payload.id);
    return true;
  });

  ipcMain.handle("attachments:list", async (_event, payload: { pageId: string }) => {
    return appShell.listAttachments(payload.pageId);
  });
  ipcMain.handle("attachments:getDataUrl", async (_event, payload: { id: string }) => {
    const attachment = await appShell.getAttachment(payload.id);
    if (!attachment || attachment.type !== "image" || !attachment.storagePath || !fs.existsSync(attachment.storagePath)) {
      return null;
    }
    const buf = fs.readFileSync(attachment.storagePath);
    const b64 = buf.toString("base64");
    const mime = attachment.mimeType || "image/png";
    return `data:${mime};base64,${b64}`;
  });
  ipcMain.handle("attachments:pickFile", async () => {
    const result = await dialog.showOpenDialog({ properties: ["openFile"] });
    if (result.canceled || result.filePaths.length === 0) {
      return null;
    }
    return result.filePaths[0];
  });
  ipcMain.handle("attachments:addFile", async (_event, payload: { pageId: string; filePath: string }) => {
    const stats = fs.statSync(payload.filePath);
    const { type, mimeType } = guessAttachmentType(payload.filePath);
    const now = new Date().toISOString();
    const attachment: Attachment = {
      id: createId(),
      pageId: payload.pageId,
      type,
      filename: path.basename(payload.filePath),
      mimeType,
      size: stats.size,
      storagePath: undefined,
      externalUrl: undefined,
      createdAt: now,
      updatedAt: now
    };
    await appShell.saveAttachment(attachment, { sourcePath: payload.filePath });
    return attachment;
  });
  ipcMain.handle("attachments:delete", async (_event, payload: { id: string }) => {
    await appShell.deleteAttachment(payload.id);
    return true;
  });
  ipcMain.handle("attachments:addLink", async (_event, payload: { pageId: string; url: string; title?: string }) => {
    const now = new Date().toISOString();
    const attachment: Attachment = {
      id: createId(),
      pageId: payload.pageId,
      type: "link",
      filename: payload.title?.trim() ? payload.title : payload.url,
      mimeType: undefined,
      size: undefined,
      storagePath: undefined,
      externalUrl: payload.url,
      previewMetadata: payload.title ? { title: payload.title } : undefined,
      createdAt: now,
      updatedAt: now
    };
    await appShell.saveAttachment(attachment);
    return attachment;
  });

  ipcMain.handle("contacts:list", async () => appShell.listContacts());
  ipcMain.handle("contacts:create", async (_event, payload: Contact) => {
    await appShell.createContact(payload);
    return payload;
  });
  ipcMain.handle("contacts:delete", async (_event, payload: { id: string }) => {
    await appShell.deleteContact(payload.id);
    return true;
  });
  ipcMain.handle("contacts:link", async (_event, payload: { pageId: string; contactId: string }) => {
    await appShell.linkContactToPage(payload.pageId, payload.contactId, new Date().toISOString());
    return true;
  });
  ipcMain.handle("contacts:unlink", async (_event, payload: { pageId: string; contactId: string }) => {
    await appShell.unlinkContactFromPage(payload.pageId, payload.contactId);
    return true;
  });
  ipcMain.handle("contacts:pageLinks", async (_event, payload: { pageId: string }) => {
    return appShell.listPageContacts(payload.pageId);
  });
  ipcMain.handle("contacts:contactPages", async (_event, payload: { contactId: string }) => {
    return appShell.listContactPages(payload.contactId);
  });

  ipcMain.handle("search", async (_event, payload: { query: string; mode?: SearchMode }) => {
    return appShell.searchPages(payload.query, payload.mode ?? "auto");
  });

  ipcMain.handle("ai:status", async () => appShell.aiAvailable());
  ipcMain.handle("ai:index", async () => {
    return appShell.indexAllEmbeddings(currentWorkspaceId);
  });

  ipcMain.handle("sync:run", async () => runSync(appShell));

  ipcMain.handle("share:create", async (_event, payload: { resourceType: ShareResourceType; resourceId: string }) => {
    return appShell.createPublicLink(payload.resourceType, payload.resourceId);
  });
  ipcMain.handle("share:list", async (_event, payload: { resourceType: ShareResourceType; resourceId: string }) => {
    return appShell.listPublicLinks(payload.resourceType, payload.resourceId);
  });
  ipcMain.handle("share:revoke", async (_event, payload: { id: string }) => {
    await appShell.revokePublicLink(payload.id);
    return true;
  });

  ipcMain.handle("shell:openExternal", async (_event, payload: { url: string }) => {
    await shell.openExternal(payload.url);
    return true;
  });
  ipcMain.handle("shell:openPath", async (_event, payload: { filePath: string }) => {
    await shell.openPath(payload.filePath);
    return true;
  });

  ipcMain.handle("settings:get", async () => {
    return {
      config: config ?? null,
      defaults: {
        dbPath: path.join(process.cwd(), "ai-note.db"),
        attachmentsPath: path.join(process.cwd(), "attachments"),
        syncMode: "server",
        syncBaseUrl: "http://localhost:4242",
        shareBaseUrl: "http://localhost:4242",
        aiBaseUrl: "http://localhost:1234",
        aiModel: "text-embedding-3-small",
        autoSync: true,
        intervalSec: 30
      }
    };
  });

  ipcMain.handle("settings:save", async (_event, payload: { config: AppConfig }) => {
    const previous = config ?? { deviceId: createId() };
    config = {
      ...previous,
      ...payload.config,
      deviceId: payload.config.deviceId ?? previous.deviceId
    };
    saveConfig(config);
    publicBaseUrl = config.sync?.shareBaseUrl ?? publicBaseUrl;
    const requiresRestart =
      previous.storage?.dbPath !== config.storage?.dbPath ||
      previous.storage?.attachmentsPath !== config.storage?.attachmentsPath ||
      previous.sync?.mode !== config.sync?.mode ||
      previous.sync?.baseUrl !== config.sync?.baseUrl ||
      previous.sync?.shareBaseUrl !== config.sync?.shareBaseUrl ||
      previous.ai?.baseUrl !== config.ai?.baseUrl ||
      previous.ai?.model !== config.ai?.model;

    if (appInstance) {
      scheduleAutoSync(appInstance);
    }

    return { ok: true, requiresRestart };
  });

  ipcMain.handle("settings:pickDbFile", async () => {
    const result = await dialog.showSaveDialog({
      title: "Select database file",
      filters: [{ name: "SQLite", extensions: ["db"] }]
    });
    if (result.canceled || !result.filePath) {
      return null;
    }
    return result.filePath;
  });

  ipcMain.handle("settings:pickDir", async () => {
    const result = await dialog.showOpenDialog({ properties: ["openDirectory"] });
    if (result.canceled || result.filePaths.length === 0) {
      return null;
    }
    return result.filePaths[0];
  });
}

function createWindow(): void {
  const mainWindow = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 960,
    minHeight: 640,
    backgroundColor: "#0f1217",
    webPreferences: {
      preload: fileURLToPath(new URL("./preload.js", import.meta.url)),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  mainWindow.loadFile(fileURLToPath(new URL("./renderer/index.html", import.meta.url)));
}

async function boot(): Promise<void> {
  appInstance = await createApp();
  registerIpc(appInstance);
  scheduleAutoSync(appInstance);
  createWindow();
}

app.whenReady().then(() => {
  boot().catch((error) => {
    console.error("Failed to start GUI", error);
    app.quit();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

app.on("before-quit", async () => {
  if (appInstance) {
    await appInstance.close();
  }
});
