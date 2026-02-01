import {
  Attachment,
  AttachmentPayload,
  Contact,
  EmbeddingService,
  NoteService,
  Notebook,
  Page,
  SearchMode,
  SearchService,
  ShareLink,
  ShareResourceType,
  SharingProvider,
  StorageProvider,
  SyncCursor,
  SyncEngine,
  TreeNode,
  Workspace,
  createId
} from "@ai-note/core";

export class DesktopApp {
  private readonly storage: StorageProvider;
  private readonly search: SearchService;
  private readonly syncEngine: SyncEngine;
  private readonly noteService: NoteService;
  private readonly embeddingService?: EmbeddingService;
  private readonly sharingProvider?: SharingProvider;

  constructor(
    storage: StorageProvider,
    noteService: NoteService,
    search: SearchService,
    syncEngine: SyncEngine,
    embeddingService?: EmbeddingService,
    sharingProvider?: SharingProvider
  ) {
    this.storage = storage;
    this.noteService = noteService;
    this.search = search;
    this.syncEngine = syncEngine;
    this.embeddingService = embeddingService;
    this.sharingProvider = sharingProvider;
  }

  async init(): Promise<void> {
    await this.storage.init();
  }

  async close(): Promise<void> {
    await this.storage.close();
  }

  async ensureWorkspace(preferredId?: string, fallbackName = "Default"): Promise<Workspace> {
    if (preferredId) {
      const preferred = await this.storage.getWorkspace(preferredId);
      if (preferred) {
        return preferred;
      }
    }

    const existing = await this.storage.listWorkspaces();
    if (existing.length > 0) {
      const root = existing.find((workspace) => !workspace.parentWorkspaceId);
      return root ?? existing[0];
    }

    return this.createWorkspace(fallbackName);
  }

  async listWorkspaces(): Promise<Workspace[]> {
    return this.storage.listWorkspaces();
  }

  async createWorkspace(name: string, parentWorkspaceId?: string | null): Promise<Workspace> {
    const workspaces = await this.storage.listWorkspaces();
    const order = nextOrder(
      workspaces.filter(
        (workspace) => (workspace.parentWorkspaceId ?? null) === (parentWorkspaceId ?? null)
      )
    );
    const now = new Date().toISOString();
    const workspace: Workspace = {
      id: createId(),
      parentWorkspaceId: parentWorkspaceId ?? null,
      name,
      order,
      createdAt: now,
      updatedAt: now
    };
    await this.noteService.saveWorkspace(workspace);
    return workspace;
  }

  async listNotebooks(workspaceId: string): Promise<Notebook[]> {
    return this.storage.listNotebooks(workspaceId);
  }

  async createNotebook(workspaceId: string, title: string, parentNotebookId?: string | null): Promise<Notebook> {
    const notebooks = await this.storage.listNotebooks(workspaceId);
    const order = nextOrder(
      notebooks.filter((notebook) => (notebook.parentNotebookId ?? null) === (parentNotebookId ?? null))
    );
    const now = new Date().toISOString();
    const notebook: Notebook = {
      id: createId(),
      workspaceId,
      parentNotebookId: parentNotebookId ?? null,
      title,
      order,
      createdAt: now,
      updatedAt: now
    };
    await this.noteService.saveNotebook(notebook);
    return notebook;
  }

  async listPages(notebookId: string): Promise<Page[]> {
    return this.storage.listPages(notebookId);
  }

  async createPage(notebookId: string, title: string, contentBody = ""): Promise<Page> {
    const pages = await this.storage.listPages(notebookId);
    const now = new Date().toISOString();
    const page: Page = {
      id: createId(),
      notebookId,
      title,
      content: {
        type: "markdown",
        body: contentBody,
        formatVersion: 1
      },
      order: nextOrder(pages),
      createdAt: now,
      updatedAt: now
    };
    await this.noteService.savePage(page);
    await this.embeddingService?.indexPage(page);
    return page;
  }

  async listTree(workspaceId?: string): Promise<TreeNode[]> {
    return this.storage.listTree(workspaceId);
  }

  async openPage(id: string): Promise<Page | null> {
    return this.storage.getPage(id);
  }

  async savePage(page: Page): Promise<void> {
    await this.noteService.savePage(page);
    await this.embeddingService?.indexPage(page);
  }

  async deletePage(id: string): Promise<void> {
    await this.noteService.deletePage(id);
  }

  async listAttachments(pageId: string): Promise<Attachment[]> {
    return this.storage.listAttachments(pageId);
  }

  async getAttachment(id: string): Promise<Attachment | null> {
    return this.storage.getAttachment(id);
  }

  async saveAttachment(attachment: Attachment, payload?: AttachmentPayload): Promise<void> {
    await this.noteService.saveAttachment(attachment, payload);
  }

  async deleteAttachment(id: string): Promise<void> {
    await this.noteService.deleteAttachment(id);
  }

  async listContacts(): Promise<Contact[]> {
    return this.storage.listContacts();
  }

  async createContact(contact: Contact): Promise<void> {
    await this.noteService.saveContact(contact);
    await this.embeddingService?.indexContact(contact);
  }

  async updateContact(contact: Contact): Promise<void> {
    await this.noteService.saveContact(contact);
    await this.embeddingService?.indexContact(contact);
  }

  async deleteContact(id: string): Promise<void> {
    await this.noteService.deleteContact(id);
  }

  async linkContactToPage(pageId: string, contactId: string, createdAt: string): Promise<void> {
    await this.noteService.linkContactToPage({ pageId, contactId, createdAt });
  }

  async unlinkContactFromPage(pageId: string, contactId: string): Promise<void> {
    await this.noteService.unlinkContactFromPage(pageId, contactId);
  }

  async listPageContacts(pageId: string): Promise<Contact[]> {
    return this.storage.listPageContacts(pageId);
  }

  async listContactPages(contactId: string): Promise<Page[]> {
    return this.storage.listContactPages(contactId);
  }

  async searchPages(query: string, mode: SearchMode = "auto") {
    return this.search.search(query, mode);
  }

  async sync(cursor?: SyncCursor): Promise<SyncCursor> {
    return this.syncEngine.run(cursor);
  }

  async createPublicLink(resourceType: ShareResourceType, resourceId: string): Promise<ShareLink> {
    if (!this.sharingProvider) {
      throw new Error("Sharing provider not configured");
    }
    return this.sharingProvider.createPublicLink(resourceType, resourceId);
  }

  async listPublicLinks(resourceType: ShareResourceType, resourceId: string): Promise<ShareLink[]> {
    if (!this.sharingProvider) {
      throw new Error("Sharing provider not configured");
    }
    return this.sharingProvider.listPublicLinks(resourceType, resourceId);
  }

  async revokePublicLink(id: string): Promise<void> {
    if (!this.sharingProvider) {
      throw new Error("Sharing provider not configured");
    }
    await this.sharingProvider.revokePublicLink(id);
  }

  async indexAllEmbeddings(workspaceId?: string): Promise<number> {
    if (!this.embeddingService) {
      return 0;
    }
    return this.embeddingService.indexAll(workspaceId);
  }

  async aiAvailable(): Promise<boolean> {
    if (!this.embeddingService) {
      return false;
    }
    return this.embeddingService.isAvailable();
  }
}

function nextOrder(items: Array<{ order: number }>): number {
  if (items.length === 0) {
    return 0;
  }
  return Math.max(...items.map((item) => item.order)) + 1;
}
