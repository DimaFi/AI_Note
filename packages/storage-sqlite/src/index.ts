import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import {
  Attachment,
  ChangeEvent,
  Contact,
  EmbeddingRecord,
  Notebook,
  Page,
  PageContent,
  ShareLink,
  ShareResourceType,
  TreeNode,
  Workspace
} from "@ai-note/core";
import {
  AttachmentPayload,
  StorageProvider,
  TextSearchOptions,
  TextSearchResult
} from "@ai-note/core";

export interface SQLiteStorageConfig {
  dbPath: string;
  attachmentsPath: string;
}

export class SQLiteStorageProvider implements StorageProvider {
  readonly id = "sqlite";
  private readonly config: SQLiteStorageConfig;
  private db?: Database.Database;

  constructor(config: SQLiteStorageConfig) {
    this.config = config;
  }

  async init(): Promise<void> {
    fs.mkdirSync(this.config.attachmentsPath, { recursive: true });
    this.db = new Database(this.config.dbPath);
    const schema = fs.readFileSync(new URL("./schema.sql", import.meta.url), "utf8");
    this.db.exec(schema);
    this.ensureWorkspaceColumns();
  }

  async close(): Promise<void> {
    this.db?.close();
    this.db = undefined;
  }

  async listWorkspaces(): Promise<Workspace[]> {
    const rows = this.getDb()
      .prepare("SELECT * FROM workspaces ORDER BY order_index, updated_at DESC")
      .all();
    return rows.map((row: any) => this.toWorkspace(row));
  }

  async getWorkspace(id: string): Promise<Workspace | null> {
    const row = this.getDb().prepare("SELECT * FROM workspaces WHERE id = ?").get(id);
    return row ? this.toWorkspace(row) : null;
  }

  async saveWorkspace(workspace: Workspace): Promise<void> {
    this.getDb()
      .prepare(
        "INSERT INTO workspaces (id, parent_workspace_id, name, order_index, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?) " +
          "ON CONFLICT(id) DO UPDATE SET parent_workspace_id = excluded.parent_workspace_id, name = excluded.name, " +
          "order_index = excluded.order_index, updated_at = excluded.updated_at"
      )
      .run(
        workspace.id,
        workspace.parentWorkspaceId ?? null,
        workspace.name,
        workspace.order,
        workspace.createdAt,
        workspace.updatedAt
      );
  }

  async listNotebooks(workspaceId: string): Promise<Notebook[]> {
    const rows = this.getDb()
      .prepare("SELECT * FROM notebooks WHERE workspace_id = ? ORDER BY order_index")
      .all(workspaceId);
    return rows.map((row: any) => this.toNotebook(row));
  }

  async getNotebook(id: string): Promise<Notebook | null> {
    const row = this.getDb().prepare("SELECT * FROM notebooks WHERE id = ?").get(id);
    return row ? this.toNotebook(row) : null;
  }

  async saveNotebook(notebook: Notebook): Promise<void> {
    this.getDb()
      .prepare(
        "INSERT INTO notebooks (id, workspace_id, parent_notebook_id, title, order_index, created_at, updated_at) " +
          "VALUES (?, ?, ?, ?, ?, ?, ?) " +
          "ON CONFLICT(id) DO UPDATE SET title = excluded.title, parent_notebook_id = excluded.parent_notebook_id, " +
          "order_index = excluded.order_index, updated_at = excluded.updated_at"
      )
      .run(
        notebook.id,
        notebook.workspaceId,
        notebook.parentNotebookId ?? null,
        notebook.title,
        notebook.order,
        notebook.createdAt,
        notebook.updatedAt
      );
  }

  async deleteNotebook(id: string): Promise<void> {
    this.getDb().prepare("DELETE FROM notebooks WHERE id = ?").run(id);
  }

  async listPages(notebookId: string): Promise<Page[]> {
    const rows = this.getDb()
      .prepare("SELECT * FROM pages WHERE notebook_id = ? ORDER BY order_index")
      .all(notebookId);
    return rows.map((row: any) => this.toPage(row));
  }

  async getPage(id: string): Promise<Page | null> {
    const row = this.getDb().prepare("SELECT * FROM pages WHERE id = ?").get(id);
    return row ? this.toPage(row) : null;
  }

  async savePage(page: Page): Promise<void> {
    this.getDb()
      .prepare(
        "INSERT INTO pages (id, notebook_id, title, content_type, content_body, content_format_version, order_index, created_at, updated_at) " +
          "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) " +
          "ON CONFLICT(id) DO UPDATE SET title = excluded.title, content_type = excluded.content_type, " +
          "content_body = excluded.content_body, content_format_version = excluded.content_format_version, " +
          "order_index = excluded.order_index, updated_at = excluded.updated_at"
      )
      .run(
        page.id,
        page.notebookId,
        page.title,
        page.content.type,
        page.content.body,
        page.content.formatVersion,
        page.order,
        page.createdAt,
        page.updatedAt
      );
  }

  async deletePage(id: string): Promise<void> {
    this.getDb().prepare("DELETE FROM pages WHERE id = ?").run(id);
  }

  async listTree(workspaceId?: string): Promise<TreeNode[]> {
    if (workspaceId) {
      const notebookRows = this.getDb()
        .prepare(
          "SELECT n.*, " +
            "(SELECT COUNT(1) FROM notebooks n2 WHERE n2.parent_notebook_id = n.id) AS child_notebooks, " +
            "(SELECT COUNT(1) FROM pages p WHERE p.notebook_id = n.id) AS child_pages " +
            "FROM notebooks n WHERE workspace_id = ? ORDER BY order_index"
        )
        .all(workspaceId) as any[];
      const pageRows = this.getDb()
        .prepare(
          "SELECT p.id, p.notebook_id, p.title, p.order_index, n.workspace_id FROM pages p " +
            "JOIN notebooks n ON n.id = p.notebook_id WHERE n.workspace_id = ? ORDER BY p.order_index"
        )
        .all(workspaceId) as any[];

      const notebooks = notebookRows.map((row: any) => ({
        id: row.id as string,
        type: "notebook" as const,
        title: row.title as string,
        parentId: row.parent_notebook_id as string | null,
        workspaceId: row.workspace_id as string,
        order: row.order_index as number,
        hasChildren: (row.child_notebooks as number) + (row.child_pages as number) > 0
      }));

      const pages = pageRows.map((row: any) => ({
        id: row.id as string,
        type: "page" as const,
        title: row.title as string,
        parentId: row.notebook_id as string,
        workspaceId: row.workspace_id as string,
        order: row.order_index as number,
        hasChildren: false
      }));

      return [...notebooks, ...pages];
    }

    const workspaceRows = this.getDb()
      .prepare(
        "SELECT w.*, " +
          "(SELECT COUNT(1) FROM workspaces w2 WHERE w2.parent_workspace_id = w.id) AS child_workspaces, " +
          "(SELECT COUNT(1) FROM notebooks n WHERE n.workspace_id = w.id) AS child_notebooks " +
          "FROM workspaces w ORDER BY order_index"
      )
      .all() as any[];

    const notebookRows = this.getDb()
      .prepare(
        "SELECT n.*, " +
          "(SELECT COUNT(1) FROM notebooks n2 WHERE n2.parent_notebook_id = n.id) AS child_notebooks, " +
          "(SELECT COUNT(1) FROM pages p WHERE p.notebook_id = n.id) AS child_pages " +
          "FROM notebooks n ORDER BY order_index"
      )
      .all() as any[];

    const pageRows = this.getDb()
      .prepare(
        "SELECT p.id, p.notebook_id, p.title, p.order_index, n.workspace_id FROM pages p " +
          "JOIN notebooks n ON n.id = p.notebook_id ORDER BY p.order_index"
      )
      .all() as any[];

    const workspaces = workspaceRows.map((row: any) => ({
      id: row.id as string,
      type: "workspace" as const,
      title: row.name as string,
      parentId: row.parent_workspace_id as string | null,
      workspaceId: row.id as string,
      order: row.order_index as number,
      hasChildren: (row.child_workspaces as number) + (row.child_notebooks as number) > 0
    }));

    const notebooks = notebookRows.map((row: any) => ({
      id: row.id as string,
      type: "notebook" as const,
      title: row.title as string,
      parentId: (row.parent_notebook_id as string | null) ?? (row.workspace_id as string),
      workspaceId: row.workspace_id as string,
      order: row.order_index as number,
      hasChildren: (row.child_notebooks as number) + (row.child_pages as number) > 0
    }));

    const pages = pageRows.map((row: any) => ({
      id: row.id as string,
      type: "page" as const,
      title: row.title as string,
      parentId: row.notebook_id as string,
      workspaceId: row.workspace_id as string,
      order: row.order_index as number,
      hasChildren: false
    }));

    return [...workspaces, ...notebooks, ...pages];
  }

  async listAttachments(pageId: string): Promise<Attachment[]> {
    const rows = this.getDb()
      .prepare("SELECT * FROM attachments WHERE page_id = ? ORDER BY created_at")
      .all(pageId);
    return rows.map((row: any) => this.toAttachment(row));
  }

  async getAttachment(id: string): Promise<Attachment | null> {
    const row = this.getDb().prepare("SELECT * FROM attachments WHERE id = ?").get(id);
    return row ? this.toAttachment(row) : null;
  }

  async saveAttachment(attachment: Attachment, payload?: AttachmentPayload): Promise<void> {
    let storagePath = attachment.storagePath;
    if (payload?.sourcePath || payload?.bytes) {
      storagePath = storagePath ?? path.join(this.config.attachmentsPath, attachment.id);
      if (payload.sourcePath) {
        fs.copyFileSync(payload.sourcePath, storagePath);
      }
      if (payload.bytes) {
        fs.writeFileSync(storagePath, payload.bytes);
      }
    }

    this.getDb()
      .prepare(
        "INSERT INTO attachments (id, page_id, type, filename, mime_type, size, storage_path, external_url, preview_metadata, created_at, updated_at) " +
          "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) " +
          "ON CONFLICT(id) DO UPDATE SET filename = excluded.filename, mime_type = excluded.mime_type, " +
          "size = excluded.size, storage_path = excluded.storage_path, external_url = excluded.external_url, " +
          "preview_metadata = excluded.preview_metadata, updated_at = excluded.updated_at"
      )
      .run(
        attachment.id,
        attachment.pageId,
        attachment.type,
        attachment.filename,
        attachment.mimeType ?? null,
        attachment.size ?? null,
        storagePath ?? null,
        attachment.externalUrl ?? null,
        attachment.previewMetadata ? JSON.stringify(attachment.previewMetadata) : null,
        attachment.createdAt,
        attachment.updatedAt
      );
  }

  async deleteAttachment(id: string): Promise<void> {
    const existing = await this.getAttachment(id);
    if (existing?.storagePath && fs.existsSync(existing.storagePath)) {
      fs.unlinkSync(existing.storagePath);
    }
    this.getDb().prepare("DELETE FROM attachments WHERE id = ?").run(id);
  }

  async listContacts(): Promise<Contact[]> {
    const rows = this.getDb().prepare("SELECT * FROM contacts ORDER BY display_name").all();
    return rows.map((row: any) => this.toContact(row));
  }

  async getContact(id: string): Promise<Contact | null> {
    const row = this.getDb().prepare("SELECT * FROM contacts WHERE id = ?").get(id);
    return row ? this.toContact(row) : null;
  }

  async saveContact(contact: Contact): Promise<void> {
    this.getDb()
      .prepare(
        "INSERT INTO contacts (id, display_name, email, phone, notes, avatar_attachment_id, created_at, updated_at) " +
          "VALUES (?, ?, ?, ?, ?, ?, ?, ?) " +
          "ON CONFLICT(id) DO UPDATE SET display_name = excluded.display_name, email = excluded.email, " +
          "phone = excluded.phone, notes = excluded.notes, avatar_attachment_id = excluded.avatar_attachment_id, " +
          "updated_at = excluded.updated_at"
      )
      .run(
        contact.id,
        contact.displayName,
        contact.email ?? null,
        contact.phone ?? null,
        contact.notes ?? null,
        contact.avatarAttachmentId ?? null,
        contact.createdAt,
        contact.updatedAt
      );
  }

  async deleteContact(id: string): Promise<void> {
    this.getDb().prepare("DELETE FROM contacts WHERE id = ?").run(id);
  }

  async linkContactToPage(link: { pageId: string; contactId: string; createdAt: string }): Promise<void> {
    this.getDb()
      .prepare("INSERT OR IGNORE INTO page_contacts (page_id, contact_id, created_at) VALUES (?, ?, ?)")
      .run(link.pageId, link.contactId, link.createdAt);
  }

  async unlinkContactFromPage(pageId: string, contactId: string): Promise<void> {
    this.getDb()
      .prepare("DELETE FROM page_contacts WHERE page_id = ? AND contact_id = ?")
      .run(pageId, contactId);
  }

  async listPageContacts(pageId: string): Promise<Contact[]> {
    const rows = this.getDb()
      .prepare(
        "SELECT c.* FROM contacts c JOIN page_contacts pc ON pc.contact_id = c.id WHERE pc.page_id = ?"
      )
      .all(pageId);
    return rows.map((row: any) => this.toContact(row));
  }

  async listContactPages(contactId: string): Promise<Page[]> {
    const rows = this.getDb()
      .prepare(
        "SELECT p.* FROM pages p JOIN page_contacts pc ON pc.page_id = p.id WHERE pc.contact_id = ?"
      )
      .all(contactId);
    return rows.map((row: any) => this.toPage(row));
  }

  async searchText(query: string, options?: TextSearchOptions): Promise<TextSearchResult[]> {
    const limit = options?.limit ?? 50;
    const like = `%${query}%`;
    const results: TextSearchResult[] = [];

    const pageRows = this.getDb()
      .prepare(
        "SELECT id, title, content_body FROM pages WHERE title LIKE ? OR content_body LIKE ? LIMIT ?"
      )
      .all(like, like, limit) as any[];
    for (const row of pageRows) {
      results.push({
        entityType: "page",
        entityId: row.id as string,
        score: 1,
        snippet: (row.content_body as string)?.slice(0, 160)
      });
    }

    const notebookRows = this.getDb()
      .prepare("SELECT id, title FROM notebooks WHERE title LIKE ? LIMIT ?")
      .all(like, limit) as any[];
    for (const row of notebookRows) {
      results.push({
        entityType: "notebook",
        entityId: row.id as string,
        score: 1,
        snippet: row.title as string
      });
    }

    const contactRows = this.getDb()
      .prepare(
        "SELECT id, display_name, notes FROM contacts WHERE display_name LIKE ? OR email LIKE ? OR phone LIKE ? OR notes LIKE ? LIMIT ?"
      )
      .all(like, like, like, like, limit) as any[];
    for (const row of contactRows) {
      results.push({
        entityType: "contact",
        entityId: row.id as string,
        score: 1,
        snippet: (row.notes as string)?.slice(0, 120)
      });
    }

    return results.slice(0, limit);
  }

  async upsertEmbedding(record: EmbeddingRecord): Promise<void> {
    this.getDb()
      .prepare(
        "INSERT INTO embeddings (id, entity_type, entity_id, provider_id, vector, updated_at) VALUES (?, ?, ?, ?, ?, ?) " +
          "ON CONFLICT(id) DO UPDATE SET vector = excluded.vector, updated_at = excluded.updated_at"
      )
      .run(
        record.id,
        record.entityType,
        record.entityId,
        record.providerId,
        JSON.stringify(record.vector),
        record.updatedAt
      );
  }

  async queryEmbedding(queryVector: number[], limit: number): Promise<EmbeddingRecord[]> {
    const rows = this.getDb().prepare("SELECT * FROM embeddings").all();
    const scored = rows.map((row: any) => {
      const vector = JSON.parse(row.vector as string) as number[];
      const score = cosineSimilarity(vector, queryVector);
      return { row, score };
    });

    scored.sort((a: { score: number }, b: { score: number }) => b.score - a.score);
    return scored.slice(0, limit).map(({ row }: { row: any }) => this.toEmbedding(row));
  }

  async appendChange(change: ChangeEvent): Promise<void> {
    this.getDb()
      .prepare(
        "INSERT INTO changes (id, entity_type, entity_id, op, data, timestamp, device_id, acknowledged) VALUES (?, ?, ?, ?, ?, ?, ?, 0)"
      )
      .run(
        change.id,
        change.entityType,
        change.entityId,
        change.op,
        change.data ? JSON.stringify(change.data) : null,
        change.timestamp,
        change.deviceId
      );
  }

  async listChanges(since?: string): Promise<ChangeEvent[]> {
    const rows = since
      ? this.getDb()
          .prepare("SELECT * FROM changes WHERE acknowledged = 0 AND timestamp > ? ORDER BY timestamp")
          .all(since)
      : this.getDb()
          .prepare("SELECT * FROM changes WHERE acknowledged = 0 ORDER BY timestamp")
          .all();

    return rows.map((row: any) => ({
      id: row.id as string,
      entityType: row.entity_type as ChangeEvent["entityType"],
      entityId: row.entity_id as string,
      op: row.op as ChangeEvent["op"],
      data: row.data ? (JSON.parse(row.data as string) as Record<string, unknown>) : undefined,
      timestamp: row.timestamp as string,
      deviceId: row.device_id as string
    }));
  }

  async acknowledgeChanges(ids: string[]): Promise<void> {
    const statement = this.getDb().prepare("UPDATE changes SET acknowledged = 1 WHERE id = ?");
    const transaction = this.getDb().transaction((items: string[]) => {
      for (const id of items) {
        statement.run(id);
      }
    });
    transaction(ids);
  }

  async saveShareLink(link: ShareLink): Promise<void> {
    this.getDb()
      .prepare(
        "INSERT INTO share_links (id, resource_type, resource_id, token, permission, created_at, expires_at, revoked_at) " +
          "VALUES (?, ?, ?, ?, ?, ?, ?, ?) " +
          "ON CONFLICT(id) DO UPDATE SET permission = excluded.permission, expires_at = excluded.expires_at, " +
          "revoked_at = excluded.revoked_at"
      )
      .run(
        link.id,
        link.resourceType,
        link.resourceId,
        link.token,
        link.permission,
        link.createdAt,
        link.expiresAt ?? null,
        link.revokedAt ?? null
      );
  }

  async getShareLink(token: string): Promise<ShareLink | null> {
    const row = this.getDb().prepare("SELECT * FROM share_links WHERE token = ?").get(token);
    return row ? this.toShareLink(row) : null;
  }

  async listShareLinks(resourceType: ShareResourceType, resourceId: string): Promise<ShareLink[]> {
    const rows = this.getDb()
      .prepare("SELECT * FROM share_links WHERE resource_type = ? AND resource_id = ?")
      .all(resourceType, resourceId);
    return rows.map((row: any) => this.toShareLink(row));
  }

  async revokeShareLink(id: string): Promise<void> {
    this.getDb()
      .prepare("UPDATE share_links SET revoked_at = ? WHERE id = ?")
      .run(new Date().toISOString(), id);
  }

  private getDb(): Database.Database {
    if (!this.db) {
      throw new Error("SQLiteStorageProvider not initialized");
    }
    return this.db;
  }

  private ensureWorkspaceColumns(): void {
    const columns = this.getDb().prepare("PRAGMA table_info(workspaces)").all() as Array<{ name: string }>;
    const hasParent = columns.some((column) => column.name === "parent_workspace_id");
    if (!hasParent) {
      this.getDb().exec("ALTER TABLE workspaces ADD COLUMN parent_workspace_id TEXT");
    }
    const hasOrder = columns.some((column) => column.name === "order_index");
    if (!hasOrder) {
      this.getDb().exec("ALTER TABLE workspaces ADD COLUMN order_index INTEGER NOT NULL DEFAULT 0");
    }
  }

  private toWorkspace(row: any): Workspace {
    return {
      id: row.id as string,
      parentWorkspaceId: row.parent_workspace_id as string | null,
      name: row.name as string,
      order: row.order_index as number,
      createdAt: row.created_at as string,
      updatedAt: row.updated_at as string
    };
  }

  private toNotebook(row: any): Notebook {
    return {
      id: row.id as string,
      workspaceId: row.workspace_id as string,
      parentNotebookId: row.parent_notebook_id as string | null,
      title: row.title as string,
      order: row.order_index as number,
      createdAt: row.created_at as string,
      updatedAt: row.updated_at as string
    };
  }

  private toPage(row: any): Page {
    return {
      id: row.id as string,
      notebookId: row.notebook_id as string,
      title: row.title as string,
      content: {
        type: row.content_type as PageContent["type"],
        body: row.content_body as string,
        formatVersion: row.content_format_version as number
      },
      order: row.order_index as number,
      createdAt: row.created_at as string,
      updatedAt: row.updated_at as string
    };
  }

  private toAttachment(row: any): Attachment {
    return {
      id: row.id as string,
      pageId: row.page_id as string,
      type: row.type as Attachment["type"],
      filename: row.filename as string,
      mimeType: row.mime_type as string | undefined,
      size: row.size as number | undefined,
      storagePath: row.storage_path as string | undefined,
      externalUrl: row.external_url as string | undefined,
      previewMetadata: row.preview_metadata ? (JSON.parse(row.preview_metadata as string) as Attachment["previewMetadata"]) : undefined,
      createdAt: row.created_at as string,
      updatedAt: row.updated_at as string
    };
  }

  private toContact(row: any): Contact {
    return {
      id: row.id as string,
      displayName: row.display_name as string,
      email: row.email as string | undefined,
      phone: row.phone as string | undefined,
      notes: row.notes as string | undefined,
      avatarAttachmentId: row.avatar_attachment_id as string | undefined,
      createdAt: row.created_at as string,
      updatedAt: row.updated_at as string
    };
  }

  private toShareLink(row: any): ShareLink {
    return {
      id: row.id as string,
      resourceType: row.resource_type as ShareResourceType,
      resourceId: row.resource_id as string,
      token: row.token as string,
      permission: row.permission as ShareLink["permission"],
      createdAt: row.created_at as string,
      expiresAt: row.expires_at as string | undefined,
      revokedAt: row.revoked_at as string | undefined
    };
  }

  private toEmbedding(row: any): EmbeddingRecord {
    return {
      id: row.id as string,
      entityType: row.entity_type as EmbeddingRecord["entityType"],
      entityId: row.entity_id as string,
      providerId: row.provider_id as string,
      vector: JSON.parse(row.vector as string) as number[],
      updatedAt: row.updated_at as string
    };
  }
}

function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0;
  let magA = 0;
  let magB = 0;
  const len = Math.min(a.length, b.length);
  for (let i = 0; i < len; i += 1) {
    dot += a[i] * b[i];
    magA += a[i] * a[i];
    magB += b[i] * b[i];
  }
  if (magA === 0 || magB === 0) {
    return 0;
  }
  return dot / (Math.sqrt(magA) * Math.sqrt(magB));
}
