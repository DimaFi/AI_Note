import { ChangeEvent, ID } from "../domain/entities.js";

export interface SyncCursor {
  value: string;
}

export interface SyncStatus {
  lastSyncAt?: string;
  connected: boolean;
}

export interface SyncPullResult {
  changes: ChangeEvent[];
  cursor: SyncCursor;
}

export interface SyncPushResult {
  acknowledgedIds: ID[];
  cursor?: SyncCursor;
}

export interface SyncProvider {
  readonly id: string;
  getStatus(): Promise<SyncStatus>;
  pull(cursor?: SyncCursor): Promise<SyncPullResult>;
  push(changes: ChangeEvent[]): Promise<SyncPushResult>;
}

export interface ConflictResolver {
  resolve(local: ChangeEvent, remote: ChangeEvent): ChangeEvent;
}
