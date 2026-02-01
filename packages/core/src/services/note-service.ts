import {
  Attachment,
  ChangeEvent,
  Contact,
  Notebook,
  Page,
  PageContactLink,
  ShareLink,
  Workspace
} from "../domain/entities.js";
import { AttachmentPayload, StorageProvider } from "../interfaces/storage.js";
import { createId } from "../utils/id.js";

export class NoteService {
  private readonly storage: StorageProvider;
  private readonly deviceId: string;

  constructor(storage: StorageProvider, deviceId: string) {
    this.storage = storage;
    this.deviceId = deviceId;
  }

  async saveWorkspace(workspace: Workspace): Promise<void> {
    await this.storage.saveWorkspace(workspace);
    await this.recordChange("workspace", workspace.id, "update", workspace);
  }

  async saveNotebook(notebook: Notebook): Promise<void> {
    await this.storage.saveNotebook(notebook);
    await this.recordChange("notebook", notebook.id, "update", notebook);
  }

  async deleteNotebook(id: string): Promise<void> {
    await this.storage.deleteNotebook(id);
    await this.recordChange("notebook", id, "delete");
  }

  async savePage(page: Page): Promise<void> {
    await this.storage.savePage(page);
    await this.recordChange("page", page.id, "update", page);
  }

  async deletePage(id: string): Promise<void> {
    await this.storage.deletePage(id);
    await this.recordChange("page", id, "delete");
  }

  async saveAttachment(attachment: Attachment, payload?: AttachmentPayload): Promise<void> {
    await this.storage.saveAttachment(attachment, payload);
    await this.recordChange("attachment", attachment.id, "update", attachment);
  }

  async deleteAttachment(id: string): Promise<void> {
    await this.storage.deleteAttachment(id);
    await this.recordChange("attachment", id, "delete");
  }

  async saveContact(contact: Contact): Promise<void> {
    await this.storage.saveContact(contact);
    await this.recordChange("contact", contact.id, "update", contact);
  }

  async deleteContact(id: string): Promise<void> {
    await this.storage.deleteContact(id);
    await this.recordChange("contact", id, "delete");
  }

  async linkContactToPage(link: PageContactLink): Promise<void> {
    await this.storage.linkContactToPage(link);
  }

  async unlinkContactFromPage(pageId: string, contactId: string): Promise<void> {
    await this.storage.unlinkContactFromPage(pageId, contactId);
  }

  async saveShareLink(link: ShareLink): Promise<void> {
    await this.storage.saveShareLink(link);
    await this.recordChange("share", link.id, "update", link);
  }

  async revokeShareLink(id: string): Promise<void> {
    await this.storage.revokeShareLink(id);
    await this.recordChange("share", id, "delete");
  }

  private async recordChange(
    entityType: ChangeEvent["entityType"],
    entityId: string,
    op: ChangeEvent["op"],
    data?: Record<string, unknown> | object
  ): Promise<void> {
    const change: ChangeEvent = {
      id: createId(),
      entityType,
      entityId,
      op,
      data: data ? (data as Record<string, unknown>) : undefined,
      timestamp: new Date().toISOString(),
      deviceId: this.deviceId
    };
    await this.storage.appendChange(change);
  }
}
