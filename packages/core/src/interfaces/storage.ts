import {
  Attachment,
  ChangeEvent,
  Contact,
  EmbeddingRecord,
  ID,
  Notebook,
  Page,
  PageContactLink,
  ShareLink,
  ShareResourceType,
  TreeNode,
  Workspace
} from "../domain/entities.js";

export interface AttachmentPayload {
  sourcePath?: string;
  bytes?: Uint8Array;
}

export interface TextSearchOptions {
  limit?: number;
  offset?: number;
}

export interface TextSearchResult {
  entityType: "page" | "notebook" | "contact";
  entityId: ID;
  score?: number;
  snippet?: string;
}

export interface StorageProvider {
  readonly id: string;
  init(): Promise<void>;
  close(): Promise<void>;

  listWorkspaces(): Promise<Workspace[]>;
  getWorkspace(id: ID): Promise<Workspace | null>;
  saveWorkspace(workspace: Workspace): Promise<void>;

  listNotebooks(workspaceId: ID): Promise<Notebook[]>;
  getNotebook(id: ID): Promise<Notebook | null>;
  saveNotebook(notebook: Notebook): Promise<void>;
  deleteNotebook(id: ID): Promise<void>;

  listPages(notebookId: ID): Promise<Page[]>;
  getPage(id: ID): Promise<Page | null>;
  savePage(page: Page): Promise<void>;
  deletePage(id: ID): Promise<void>;

  listTree(workspaceId?: ID): Promise<TreeNode[]>;

  listAttachments(pageId: ID): Promise<Attachment[]>;
  getAttachment(id: ID): Promise<Attachment | null>;
  saveAttachment(attachment: Attachment, payload?: AttachmentPayload): Promise<void>;
  deleteAttachment(id: ID): Promise<void>;

  listContacts(): Promise<Contact[]>;
  getContact(id: ID): Promise<Contact | null>;
  saveContact(contact: Contact): Promise<void>;
  deleteContact(id: ID): Promise<void>;
  linkContactToPage(link: PageContactLink): Promise<void>;
  unlinkContactFromPage(pageId: ID, contactId: ID): Promise<void>;
  listPageContacts(pageId: ID): Promise<Contact[]>;
  listContactPages(contactId: ID): Promise<Page[]>;

  searchText(query: string, options?: TextSearchOptions): Promise<TextSearchResult[]>;

  upsertEmbedding(record: EmbeddingRecord): Promise<void>;
  queryEmbedding(queryVector: number[], limit: number): Promise<EmbeddingRecord[]>;

  appendChange(change: ChangeEvent): Promise<void>;
  listChanges(since?: string): Promise<ChangeEvent[]>;
  acknowledgeChanges(ids: string[]): Promise<void>;

  saveShareLink(link: ShareLink): Promise<void>;
  getShareLink(token: string): Promise<ShareLink | null>;
  listShareLinks(resourceType: ShareResourceType, resourceId: ID): Promise<ShareLink[]>;
  revokeShareLink(id: ID): Promise<void>;
}
