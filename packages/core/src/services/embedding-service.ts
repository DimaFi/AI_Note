import { AIProvider } from "../interfaces/ai.js";
import { StorageProvider } from "../interfaces/storage.js";
import { Contact, EntityType, Page, Workspace } from "../domain/entities.js";

interface EmbeddableItem {
  entityType: EntityType;
  entityId: string;
  text: string;
  updatedAt: string;
}

export class EmbeddingService {
  private readonly storage: StorageProvider;
  private readonly aiProvider?: AIProvider;

  constructor(storage: StorageProvider, aiProvider?: AIProvider) {
    this.storage = storage;
    this.aiProvider = aiProvider;
  }

  async isAvailable(): Promise<boolean> {
    if (!this.aiProvider) {
      return false;
    }
    return this.aiProvider.isAvailable();
  }

  async indexPage(page: Page): Promise<boolean> {
    const text = `${page.title}\n${page.content.body}`;
    return this.indexItems([
      {
        entityType: "page",
        entityId: page.id,
        text,
        updatedAt: page.updatedAt
      }
    ]);
  }

  async indexContact(contact: Contact): Promise<boolean> {
    const text = [
      contact.displayName,
      contact.email,
      contact.phone,
      contact.notes
    ]
      .filter(Boolean)
      .join("\n");
    return this.indexItems([
      {
        entityType: "contact",
        entityId: contact.id,
        text,
        updatedAt: contact.updatedAt
      }
    ]);
  }

  async indexAll(workspaceId?: string): Promise<number> {
    if (!this.aiProvider) {
      return 0;
    }
    const available = await this.aiProvider.isAvailable();
    if (!available) {
      return 0;
    }

    const items: EmbeddableItem[] = [];
    const workspaces = workspaceId
      ? await this.listWorkspaceById(workspaceId)
      : await this.storage.listWorkspaces();

    for (const workspace of workspaces) {
      const notebooks = await this.storage.listNotebooks(workspace.id);
      for (const notebook of notebooks) {
        const pages = await this.storage.listPages(notebook.id);
        for (const page of pages) {
          items.push({
            entityType: "page",
            entityId: page.id,
            text: `${page.title}\n${page.content.body}`,
            updatedAt: page.updatedAt
          });
        }
      }
    }

    const contacts = await this.storage.listContacts();
    for (const contact of contacts) {
      items.push({
        entityType: "contact",
        entityId: contact.id,
        text: [
          contact.displayName,
          contact.email,
          contact.phone,
          contact.notes
        ]
          .filter(Boolean)
          .join("\n"),
        updatedAt: contact.updatedAt
      });
    }

    if (items.length === 0) {
      return 0;
    }

    await this.indexItems(items);
    return items.length;
  }

  private async indexItems(items: EmbeddableItem[]): Promise<boolean> {
    if (!this.aiProvider) {
      return false;
    }
    const available = await this.aiProvider.isAvailable();
    if (!available) {
      return false;
    }

    const batchSize = 16;
    for (let i = 0; i < items.length; i += batchSize) {
      const batch = items.slice(i, i + batchSize);
      const vectors = await this.aiProvider.embed(batch.map((item) => item.text));
      for (let index = 0; index < batch.length; index += 1) {
        const item = batch[index];
        const vector = vectors[index];
        await this.storage.upsertEmbedding({
          id: buildEmbeddingId(this.aiProvider.metadata.id, item.entityType, item.entityId),
          entityType: item.entityType,
          entityId: item.entityId,
          providerId: this.aiProvider.metadata.id,
          vector,
          updatedAt: item.updatedAt
        });
      }
    }

    return true;
  }

  private async listWorkspaceById(workspaceId: string): Promise<Workspace[]> {
    const workspace = await this.storage.getWorkspace(workspaceId);
    return workspace ? [workspace] : [];
  }
}

function buildEmbeddingId(providerId: string, entityType: EntityType, entityId: string): string {
  return `${providerId}:${entityType}:${entityId}`;
}
