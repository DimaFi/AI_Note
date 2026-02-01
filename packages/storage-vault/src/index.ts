import {
  Attachment,
  ChangeEvent,
  Contact,
  EmbeddingRecord,
  Notebook,
  Page,
  PageContactLink,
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

export interface VaultStorageConfig {
  rootPath: string;
}

export class FilesystemVaultStorage implements StorageProvider {
  readonly id = "vault";
  private readonly config: VaultStorageConfig;

  constructor(config: VaultStorageConfig) {
    this.config = config;
  }

  async init(): Promise<void> {
    void this.config;
    throw new Error("FilesystemVaultStorage not implemented");
  }

  async close(): Promise<void> {
    throw new Error("FilesystemVaultStorage not implemented");
  }

  async listWorkspaces(): Promise<Workspace[]> {
    throw new Error("FilesystemVaultStorage not implemented");
  }

  async getWorkspace(_id: string): Promise<Workspace | null> {
    throw new Error("FilesystemVaultStorage not implemented");
  }

  async saveWorkspace(_workspace: Workspace): Promise<void> {
    throw new Error("FilesystemVaultStorage not implemented");
  }

  async listNotebooks(_workspaceId: string): Promise<Notebook[]> {
    throw new Error("FilesystemVaultStorage not implemented");
  }

  async getNotebook(_id: string): Promise<Notebook | null> {
    throw new Error("FilesystemVaultStorage not implemented");
  }

  async saveNotebook(_notebook: Notebook): Promise<void> {
    throw new Error("FilesystemVaultStorage not implemented");
  }

  async deleteNotebook(_id: string): Promise<void> {
    throw new Error("FilesystemVaultStorage not implemented");
  }

  async listPages(_notebookId: string): Promise<Page[]> {
    throw new Error("FilesystemVaultStorage not implemented");
  }

  async getPage(_id: string): Promise<Page | null> {
    throw new Error("FilesystemVaultStorage not implemented");
  }

  async savePage(_page: Page): Promise<void> {
    throw new Error("FilesystemVaultStorage not implemented");
  }

  async deletePage(_id: string): Promise<void> {
    throw new Error("FilesystemVaultStorage not implemented");
  }

  async listTree(_workspaceId?: string): Promise<TreeNode[]> {
    throw new Error("FilesystemVaultStorage not implemented");
  }

  async listAttachments(_pageId: string): Promise<Attachment[]> {
    throw new Error("FilesystemVaultStorage not implemented");
  }

  async getAttachment(_id: string): Promise<Attachment | null> {
    throw new Error("FilesystemVaultStorage not implemented");
  }

  async saveAttachment(_attachment: Attachment, _payload?: AttachmentPayload): Promise<void> {
    throw new Error("FilesystemVaultStorage not implemented");
  }

  async deleteAttachment(_id: string): Promise<void> {
    throw new Error("FilesystemVaultStorage not implemented");
  }

  async listContacts(): Promise<Contact[]> {
    throw new Error("FilesystemVaultStorage not implemented");
  }

  async getContact(_id: string): Promise<Contact | null> {
    throw new Error("FilesystemVaultStorage not implemented");
  }

  async saveContact(_contact: Contact): Promise<void> {
    throw new Error("FilesystemVaultStorage not implemented");
  }

  async deleteContact(_id: string): Promise<void> {
    throw new Error("FilesystemVaultStorage not implemented");
  }

  async linkContactToPage(_link: PageContactLink): Promise<void> {
    throw new Error("FilesystemVaultStorage not implemented");
  }

  async unlinkContactFromPage(_pageId: string, _contactId: string): Promise<void> {
    throw new Error("FilesystemVaultStorage not implemented");
  }

  async listPageContacts(_pageId: string): Promise<Contact[]> {
    throw new Error("FilesystemVaultStorage not implemented");
  }

  async listContactPages(_contactId: string): Promise<Page[]> {
    throw new Error("FilesystemVaultStorage not implemented");
  }

  async searchText(_query: string, _options?: TextSearchOptions): Promise<TextSearchResult[]> {
    throw new Error("FilesystemVaultStorage not implemented");
  }

  async upsertEmbedding(_record: EmbeddingRecord): Promise<void> {
    throw new Error("FilesystemVaultStorage not implemented");
  }

  async queryEmbedding(_queryVector: number[], _limit: number): Promise<EmbeddingRecord[]> {
    throw new Error("FilesystemVaultStorage not implemented");
  }

  async appendChange(_change: ChangeEvent): Promise<void> {
    throw new Error("FilesystemVaultStorage not implemented");
  }

  async listChanges(_since?: string): Promise<ChangeEvent[]> {
    throw new Error("FilesystemVaultStorage not implemented");
  }

  async acknowledgeChanges(_ids: string[]): Promise<void> {
    throw new Error("FilesystemVaultStorage not implemented");
  }

  async saveShareLink(_link: ShareLink): Promise<void> {
    throw new Error("FilesystemVaultStorage not implemented");
  }

  async getShareLink(_token: string): Promise<ShareLink | null> {
    throw new Error("FilesystemVaultStorage not implemented");
  }

  async listShareLinks(_resourceType: ShareResourceType, _resourceId: string): Promise<ShareLink[]> {
    throw new Error("FilesystemVaultStorage not implemented");
  }

  async revokeShareLink(_id: string): Promise<void> {
    throw new Error("FilesystemVaultStorage not implemented");
  }
}
