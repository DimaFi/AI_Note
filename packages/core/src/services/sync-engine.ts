import { ChangeEvent, ShareLink, Workspace } from "../domain/entities.js";
import { StorageProvider } from "../interfaces/storage.js";
import { ConflictResolver, SyncCursor, SyncProvider } from "../interfaces/sync.js";

class LastWriteWinsResolver implements ConflictResolver {
  resolve(local: ChangeEvent, remote: ChangeEvent): ChangeEvent {
    if (!local.data || !remote.data) {
      return remote;
    }
    const localUpdatedAt = (local.data as { updatedAt?: string }).updatedAt;
    const remoteUpdatedAt = (remote.data as { updatedAt?: string }).updatedAt;
    if (!localUpdatedAt || !remoteUpdatedAt) {
      return remote;
    }
    return Date.parse(remoteUpdatedAt) >= Date.parse(localUpdatedAt) ? remote : local;
  }
}

export class SyncEngine {
  private readonly storage: StorageProvider;
  private readonly sync: SyncProvider;
  private readonly resolver: ConflictResolver;

  constructor(storage: StorageProvider, sync: SyncProvider, resolver?: ConflictResolver) {
    this.storage = storage;
    this.sync = sync;
    this.resolver = resolver ?? new LastWriteWinsResolver();
  }

  async run(cursor?: SyncCursor): Promise<SyncCursor> {
    const localChanges = await this.storage.listChanges(cursor?.value);
    if (localChanges.length > 0) {
      const pushResult = await this.sync.push(localChanges);
      if (pushResult.acknowledgedIds.length > 0) {
        await this.storage.acknowledgeChanges(pushResult.acknowledgedIds);
      }
    }

    const pullResult = await this.sync.pull(cursor);
    for (const change of pullResult.changes) {
      await this.applyRemoteChange(change);
    }

    return pullResult.cursor;
  }

  private async applyRemoteChange(change: ChangeEvent): Promise<void> {
    switch (change.entityType) {
      case "workspace":
        if (change.op !== "delete" && change.data) {
          await this.storage.saveWorkspace(change.data as unknown as Workspace);
        }
        break;
      case "notebook":
        await this.applyEntityChange(change, (id) => this.storage.getNotebook(id), (entity) => this.storage.saveNotebook(entity), (id) => this.storage.deleteNotebook(id));
        break;
      case "page":
        await this.applyEntityChange(change, (id) => this.storage.getPage(id), (entity) => this.storage.savePage(entity), (id) => this.storage.deletePage(id));
        break;
      case "attachment":
        await this.applyEntityChange(change, (id) => this.storage.getAttachment(id), (entity) => this.storage.saveAttachment(entity), (id) => this.storage.deleteAttachment(id));
        break;
      case "contact":
        await this.applyEntityChange(change, (id) => this.storage.getContact(id), (entity) => this.storage.saveContact(entity), (id) => this.storage.deleteContact(id));
        break;
      case "share":
        await this.applyEntityChange<ShareLink>(
          change,
          async () => null,
          (entity) => this.storage.saveShareLink(entity),
          (id) => this.storage.revokeShareLink(id)
        );
        break;
      default:
        return;
    }
  }

  private async applyEntityChange<T extends { id: string; updatedAt?: string }>(
    change: ChangeEvent,
    getLocal: (id: string) => Promise<T | null>,
    save: (entity: T) => Promise<void>,
    deleteFn: (id: string) => Promise<void>
  ): Promise<void> {
    if (change.op === "delete") {
      await deleteFn(change.entityId);
      return;
    }

    if (!change.data) {
      return;
    }

    const remote = change.data as T;
    const local = await getLocal(change.entityId);
    if (!local) {
      await save(remote);
      return;
    }

    const resolved = this.resolver.resolve(
      { ...change, data: local },
      { ...change, data: remote }
    );

    if (resolved.data) {
      await save(resolved.data as T);
    }
  }
}
