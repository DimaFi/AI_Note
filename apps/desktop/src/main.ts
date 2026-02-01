import { createInterface } from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import fs from "node:fs";
import path from "node:path";
import {
  Contact,
  EmbeddingService,
  NoteService,
  SearchMode,
  SearchService,
  SyncEngine,
  TreeNode,
  createId
} from "@ai-note/core";
import { SQLiteStorageProvider } from "@ai-note/storage-sqlite";
import { OpenAICompatibleProvider } from "@ai-note/ai-openai-compatible";
import { ServerSyncProvider } from "@ai-note/sync-server";
import { LocalOnlySyncProvider } from "@ai-note/sync-local";
import { PublicLinkSharingProvider } from "@ai-note/sharing-public-link";
import { DesktopApp } from "./app.js";

interface AppConfig {
  deviceId: string;
  currentWorkspaceId?: string;
  syncCursor?: string;
}

const CONFIG_DIR = ".ai-note";
const CONFIG_PATH = path.join(CONFIG_DIR, "config.json");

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

function saveConfig(config: AppConfig): void {
  if (!fs.existsSync(CONFIG_DIR)) {
    fs.mkdirSync(CONFIG_DIR, { recursive: true });
  }
  fs.writeFileSync(CONFIG_PATH, JSON.stringify(config, null, 2));
}

function parseArgs(line: string): string[] {
  const matches = line.match(/(?:[^\s"]+|"[^"]*")+/g);
  if (!matches) {
    return [];
  }
  return matches.map((match) => match.replace(/^"|"$/g, ""));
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

function renderTree(nodes: TreeNode[]): string[] {
  const byParent = new Map<string | null, TreeNode[]>();
  for (const node of nodes) {
    const parentKey = node.parentId ?? null;
    const list = byParent.get(parentKey) ?? [];
    list.push(node);
    byParent.set(parentKey, list);
  }
  for (const list of byParent.values()) {
    list.sort((a, b) => a.order - b.order);
  }

  const lines: string[] = [];
  const walk = (parentId: string | null, depth: number) => {
    const children = byParent.get(parentId) ?? [];
    for (const child of children) {
      const prefix = "  ".repeat(depth);
      const label = child.type === "notebook" ? "[N]" : "[P]";
      lines.push(`${prefix}${label} ${child.title} (${child.id})`);
      if (child.type === "notebook") {
        walk(child.id, depth + 1);
      }
    }
  };
  walk(null, 0);
  return lines;
}

async function readMultiline(rl: ReturnType<typeof createInterface>, prompt: string): Promise<string> {
  const lines: string[] = [];
  while (true) {
    const line = await rl.question(lines.length === 0 ? prompt : "");
    if (line.trim() === ".") {
      break;
    }
    lines.push(line);
  }
  return lines.join("\n");
}

function buildPublicUrl(baseUrl: string, token: string): string {
  return `${baseUrl.replace(/\/$/, "")}/share/public/${token}`;
}

async function main(): Promise<void> {
  const config = loadConfig();
  const deviceId = process.env.DEVICE_ID ?? config.deviceId;
  if (deviceId !== config.deviceId) {
    config.deviceId = deviceId;
    saveConfig(config);
  }

  const dbPath = process.env.DB_PATH ?? "./ai-note.db";
  const attachmentsPath = process.env.ATTACHMENTS_PATH ?? "./attachments";
  const storage = new SQLiteStorageProvider({ dbPath, attachmentsPath });

  const aiBaseUrl = process.env.AI_BASE_URL ?? "http://localhost:1234";
  const aiModel = process.env.AI_MODEL ?? "text-embedding-3-small";
  const aiApiKey = process.env.AI_API_KEY;
  const aiProvider = new OpenAICompatibleProvider({
    baseUrl: aiBaseUrl,
    apiKey: aiApiKey,
    model: aiModel
  });

  const syncMode = process.env.SYNC_MODE ?? "server";
  const syncBaseUrl = process.env.SYNC_BASE_URL ?? "http://localhost:4242";
  const syncApiKey = process.env.SYNC_API_KEY;
  const syncProvider =
    syncMode === "local"
      ? new LocalOnlySyncProvider()
      : new ServerSyncProvider({ baseUrl: syncBaseUrl, deviceId, apiKey: syncApiKey });

  const shareBaseUrl = process.env.SHARE_BASE_URL ?? syncBaseUrl;
  const shareApiKey = process.env.SHARE_API_KEY ?? syncApiKey;
  const sharingProvider = new PublicLinkSharingProvider({
    baseUrl: shareBaseUrl,
    apiKey: shareApiKey
  });

  const searchService = new SearchService(storage, aiProvider);
  const noteService = new NoteService(storage, deviceId);
  const embeddingService = new EmbeddingService(storage, aiProvider);
  const syncEngine = new SyncEngine(storage, syncProvider);
  const app = new DesktopApp(storage, noteService, searchService, syncEngine, embeddingService, sharingProvider);

  await app.init();
  let currentWorkspace = await app.ensureWorkspace(config.currentWorkspaceId);
  if (currentWorkspace.id !== config.currentWorkspaceId) {
    config.currentWorkspaceId = currentWorkspace.id;
    saveConfig(config);
  }

  const rl = createInterface({ input, output });
  const promptLabel = () => `ai-note(${currentWorkspace.name})> `;

  console.log("AI Note CLI ready. Type 'help' for commands.");

  const showHelp = () => {
    console.log(
      [
        "help",
        "workspace list | create <name> | use <id>",
        "tree",
        "notebook list | create <title> [parentId]",
        "page list <notebookId> | create <notebookId> <title> | open <pageId> | edit <pageId> | delete <pageId>",
        "attachments list <pageId> | add-file <pageId> <path> | add-link <pageId> <url> [title]",
        "contacts list | create <displayName> | link <pageId> <contactId> | unlink <pageId> <contactId> | pages <contactId>",
        "search [auto|text|semantic] <query>",
        "ai status | index",
        "sync",
        "share create <page|notebook> <id> | list <page|notebook> <id> | revoke <linkId>",
        "exit"
      ].join("\n")
    );
  };

  const handleWorkspaceCreate = async (name: string) => {
    const workspace = await app.createWorkspace(name);
    currentWorkspace = workspace;
    config.currentWorkspaceId = workspace.id;
    saveConfig(config);
    console.log(`Workspace created: ${workspace.name} (${workspace.id})`);
  };

  const handleWorkspaceUse = async (id: string) => {
    const workspace = await app.ensureWorkspace(id);
    currentWorkspace = workspace;
    config.currentWorkspaceId = workspace.id;
    saveConfig(config);
    console.log(`Current workspace: ${workspace.name} (${workspace.id})`);
  };

  const handleSync = async () => {
    const cursor = config.syncCursor ? { value: config.syncCursor } : undefined;
    const newCursor = await app.sync(cursor);
    config.syncCursor = newCursor.value;
    saveConfig(config);
    console.log(`Sync complete. Cursor: ${newCursor.value}`);
  };

  while (true) {
    const line = await rl.question(promptLabel());
    const args = parseArgs(line.trim());
    if (args.length === 0) {
      continue;
    }

    const [command, subcommand, ...rest] = args;
    try {
      if (command === "help") {
        showHelp();
        continue;
      }

      if (command === "exit" || command === "quit") {
        break;
      }

      if (command === "workspace") {
        if (subcommand === "list") {
          const workspaces = await app.listWorkspaces();
          for (const workspace of workspaces) {
            const marker = workspace.id === currentWorkspace.id ? "*" : " ";
            console.log(`${marker} ${workspace.name} (${workspace.id})`);
          }
          continue;
        }
        if (subcommand === "create") {
          const name = rest.join(" ").trim();
          if (!name) {
            console.log("Name required.");
            continue;
          }
          await handleWorkspaceCreate(name);
          continue;
        }
        if (subcommand === "use") {
          const id = rest[0];
          if (!id) {
            console.log("Workspace id required.");
            continue;
          }
          await handleWorkspaceUse(id);
          continue;
        }
        console.log("Unknown workspace command.");
        continue;
      }

      if (command === "tree") {
        const nodes = await app.listTree(currentWorkspace.id);
        const lines = renderTree(nodes);
        if (lines.length === 0) {
          console.log("No notebooks or pages yet.");
        } else {
          console.log(lines.join("\n"));
        }
        continue;
      }

      if (command === "notebook") {
        if (subcommand === "list") {
          const notebooks = await app.listNotebooks(currentWorkspace.id);
          for (const notebook of notebooks) {
            console.log(`${notebook.title} (${notebook.id}) parent=${notebook.parentNotebookId ?? "root"}`);
          }
          continue;
        }
        if (subcommand === "create") {
          const title = rest[0] ? rest[0] : "";
          const parentId = rest[1];
          if (!title) {
            console.log("Title required.");
            continue;
          }
          const notebook = await app.createNotebook(currentWorkspace.id, title, parentId);
          console.log(`Notebook created: ${notebook.title} (${notebook.id})`);
          continue;
        }
        console.log("Unknown notebook command.");
        continue;
      }

      if (command === "page") {
        if (subcommand === "list") {
          const notebookId = rest[0];
          if (!notebookId) {
            console.log("Notebook id required.");
            continue;
          }
          const pages = await app.listPages(notebookId);
          for (const page of pages) {
            console.log(`${page.title} (${page.id})`);
          }
          continue;
        }
        if (subcommand === "create") {
          const notebookId = rest[0];
          const title = rest.slice(1).join(" ");
          if (!notebookId || !title) {
            console.log("Usage: page create <notebookId> <title>");
            continue;
          }
          const page = await app.createPage(notebookId, title);
          console.log(`Page created: ${page.title} (${page.id})`);
          continue;
        }
        if (subcommand === "open") {
          const pageId = rest[0];
          if (!pageId) {
            console.log("Page id required.");
            continue;
          }
          const page = await app.openPage(pageId);
          if (!page) {
            console.log("Page not found.");
            continue;
          }
          console.log(`${page.title} (${page.id})`);
          console.log(page.content.body);
          continue;
        }
        if (subcommand === "edit") {
          const pageId = rest[0];
          if (!pageId) {
            console.log("Page id required.");
            continue;
          }
          const page = await app.openPage(pageId);
          if (!page) {
            console.log("Page not found.");
            continue;
          }
          const newTitle = await rl.question(`Title (blank to keep "${page.title}"): `);
          const updateContent = await rl.question("Update content? (y/n): ");
          let contentBody = page.content.body;
          if (updateContent.trim().toLowerCase().startsWith("y")) {
            contentBody = await readMultiline(rl, "Enter content, end with '.' on its own line:\n");
          }
          const updated = {
            ...page,
            title: newTitle.trim() ? newTitle.trim() : page.title,
            content: {
              ...page.content,
              body: contentBody
            },
            updatedAt: new Date().toISOString()
          };
          await app.savePage(updated);
          console.log(`Page updated: ${updated.title} (${updated.id})`);
          continue;
        }
        if (subcommand === "delete") {
          const pageId = rest[0];
          if (!pageId) {
            console.log("Page id required.");
            continue;
          }
          await app.deletePage(pageId);
          console.log("Page deleted.");
          continue;
        }
        console.log("Unknown page command.");
        continue;
      }

      if (command === "attachments") {
        if (subcommand === "list") {
          const pageId = rest[0];
          if (!pageId) {
            console.log("Page id required.");
            continue;
          }
          const attachments = await app.listAttachments(pageId);
          if (attachments.length === 0) {
            console.log("No attachments.");
            continue;
          }
          for (const attachment of attachments) {
            console.log(
              `${attachment.type} ${attachment.filename} (${attachment.id}) ${attachment.externalUrl ?? ""}`
            );
          }
          continue;
        }
        if (subcommand === "add-file") {
          const pageId = rest[0];
          const filePath = rest[1];
          if (!pageId || !filePath) {
            console.log("Usage: attachments add-file <pageId> <path>");
            continue;
          }
          if (!fs.existsSync(filePath)) {
            console.log("File not found.");
            continue;
          }
          const stats = fs.statSync(filePath);
          const { type, mimeType } = guessAttachmentType(filePath);
          const attachmentId = createId();
          await app.saveAttachment(
            {
              id: attachmentId,
              pageId,
              type,
              filename: path.basename(filePath),
              mimeType,
              size: stats.size,
              storagePath: undefined,
              externalUrl: undefined,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString()
            },
            { sourcePath: filePath }
          );
          console.log(`Attachment added: ${attachmentId}`);
          continue;
        }
        if (subcommand === "add-link") {
          const pageId = rest[0];
          const url = rest[1];
          const title = rest.slice(2).join(" ");
          if (!pageId || !url) {
            console.log("Usage: attachments add-link <pageId> <url> [title]");
            continue;
          }
          const now = new Date().toISOString();
          const attachmentId = createId();
          await app.saveAttachment({
            id: attachmentId,
            pageId,
            type: "link",
            filename: title || url,
            mimeType: undefined,
            size: undefined,
            storagePath: undefined,
            externalUrl: url,
            previewMetadata: title ? { title } : undefined,
            createdAt: now,
            updatedAt: now
          });
          console.log(`Link attachment added: ${attachmentId}`);
          continue;
        }
        console.log("Unknown attachments command.");
        continue;
      }

      if (command === "contacts") {
        if (subcommand === "list") {
          const contacts = await app.listContacts();
          if (contacts.length === 0) {
            console.log("No contacts.");
            continue;
          }
          for (const contact of contacts) {
            console.log(`${contact.displayName} (${contact.id}) ${contact.email ?? ""}`);
          }
          continue;
        }
        if (subcommand === "create") {
          const displayName = rest.join(" ").trim();
          if (!displayName) {
            console.log("Display name required.");
            continue;
          }
          const email = (await rl.question("Email (optional): ")).trim() || undefined;
          const phone = (await rl.question("Phone (optional): ")).trim() || undefined;
          const notes = await readMultiline(rl, "Notes (optional, '.' to finish):\n");
          const now = new Date().toISOString();
          const contact: Contact = {
            id: createId(),
            displayName,
            email,
            phone,
            notes: notes.trim() ? notes : undefined,
            createdAt: now,
            updatedAt: now
          };
          await app.createContact(contact);
          console.log(`Contact created: ${contact.displayName} (${contact.id})`);
          continue;
        }
        if (subcommand === "link") {
          const pageId = rest[0];
          const contactId = rest[1];
          if (!pageId || !contactId) {
            console.log("Usage: contacts link <pageId> <contactId>");
            continue;
          }
          await app.linkContactToPage(pageId, contactId, new Date().toISOString());
          console.log("Contact linked to page.");
          continue;
        }
        if (subcommand === "unlink") {
          const pageId = rest[0];
          const contactId = rest[1];
          if (!pageId || !contactId) {
            console.log("Usage: contacts unlink <pageId> <contactId>");
            continue;
          }
          await app.unlinkContactFromPage(pageId, contactId);
          console.log("Contact unlinked from page.");
          continue;
        }
        if (subcommand === "pages") {
          const contactId = rest[0];
          if (!contactId) {
            console.log("Contact id required.");
            continue;
          }
          const pages = await app.listContactPages(contactId);
          for (const page of pages) {
            console.log(`${page.title} (${page.id})`);
          }
          continue;
        }
        console.log("Unknown contacts command.");
        continue;
      }

      if (command === "search") {
        const modeArg = subcommand && ["auto", "text", "semantic"].includes(subcommand) ? subcommand : undefined;
        const query = modeArg ? rest.join(" ") : [subcommand, ...rest].join(" ");
        if (!query.trim()) {
          console.log("Query required.");
          continue;
        }
        const mode = (modeArg ?? "auto") as SearchMode;
        const results = await app.searchPages(query, mode);
        if (results.length === 0) {
          console.log("No results.");
          continue;
        }
        for (const result of results) {
          console.log(`${result.entityType} ${result.entityId} ${result.snippet ?? ""}`);
        }
        continue;
      }

      if (command === "ai") {
        if (subcommand === "status") {
          const available = await app.aiAvailable();
          console.log(available ? "AI provider available." : "AI provider unavailable.");
          continue;
        }
        if (subcommand === "index") {
          const count = await app.indexAllEmbeddings(currentWorkspace.id);
          console.log(`Indexed ${count} items.`);
          continue;
        }
        console.log("Unknown ai command.");
        continue;
      }

      if (command === "sync") {
        await handleSync();
        continue;
      }

      if (command === "share") {
        if (subcommand === "create") {
          const resourceType = rest[0] as "page" | "notebook" | undefined;
          const resourceId = rest[1];
          if (!resourceType || !resourceId) {
            console.log("Usage: share create <page|notebook> <id>");
            continue;
          }
          const link = await app.createPublicLink(resourceType, resourceId);
          console.log(`Share link: ${link.id} token=${link.token}`);
          console.log(`Public URL: ${buildPublicUrl(shareBaseUrl, link.token)}`);
          continue;
        }
        if (subcommand === "list") {
          const resourceType = rest[0] as "page" | "notebook" | undefined;
          const resourceId = rest[1];
          if (!resourceType || !resourceId) {
            console.log("Usage: share list <page|notebook> <id>");
            continue;
          }
          const links = await app.listPublicLinks(resourceType, resourceId);
          for (const link of links) {
            console.log(`${link.id} token=${link.token} revoked=${link.revokedAt ? "yes" : "no"}`);
          }
          continue;
        }
        if (subcommand === "revoke") {
          const linkId = rest[0];
          if (!linkId) {
            console.log("Usage: share revoke <linkId>");
            continue;
          }
          await app.revokePublicLink(linkId);
          console.log("Share link revoked.");
          continue;
        }
        console.log("Unknown share command.");
        continue;
      }

      console.log("Unknown command. Type 'help' for commands.");
    } catch (error) {
      console.error("Command failed:", error);
    }
  }

  rl.close();
  await app.close();
}

main().catch((error) => {
  console.error("Failed to start DesktopApp", error);
  process.exitCode = 1;
});
