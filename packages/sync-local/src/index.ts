import { ChangeEvent } from "@ai-note/core";
import { SyncCursor, SyncProvider, SyncPullResult, SyncPushResult, SyncStatus } from "@ai-note/core";

export class LocalOnlySyncProvider implements SyncProvider {
  readonly id = "local-only";

  async getStatus(): Promise<SyncStatus> {
    return { connected: false };
  }

  async pull(cursor?: SyncCursor): Promise<SyncPullResult> {
    return {
      changes: [],
      cursor: cursor ?? { value: new Date().toISOString() }
    };
  }

  async push(changes: ChangeEvent[]): Promise<SyncPushResult> {
    return {
      acknowledgedIds: changes.map((change) => change.id)
    };
  }
}
