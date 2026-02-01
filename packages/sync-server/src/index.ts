import { ChangeEvent } from "@ai-note/core";
import { SyncCursor, SyncProvider, SyncPullResult, SyncPushResult, SyncStatus } from "@ai-note/core";

export interface ServerSyncConfig {
  baseUrl: string;
  deviceId: string;
  apiKey?: string;
}

export class ServerSyncProvider implements SyncProvider {
  readonly id = "server";
  private readonly config: ServerSyncConfig;

  constructor(config: ServerSyncConfig) {
    this.config = config;
  }

  async getStatus(): Promise<SyncStatus> {
    try {
      const response = await fetch(`${this.config.baseUrl}/health`);
      return { connected: response.ok };
    } catch {
      return { connected: false };
    }
  }

  async pull(cursor?: SyncCursor): Promise<SyncPullResult> {
    const url = new URL(`${this.config.baseUrl}/sync/pull`);
    if (cursor?.value) {
      url.searchParams.set("cursor", cursor.value);
    }
    url.searchParams.set("deviceId", this.config.deviceId);

    const response = await fetch(url.toString(), {
      headers: this.buildHeaders()
    });

    if (!response.ok) {
      throw new Error(`Sync pull failed: ${response.status}`);
    }

    return (await response.json()) as SyncPullResult;
  }

  async push(changes: ChangeEvent[]): Promise<SyncPushResult> {
    const response = await fetch(`${this.config.baseUrl}/sync/push`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...this.buildHeaders()
      },
      body: JSON.stringify({
        deviceId: this.config.deviceId,
        changes
      })
    });

    if (!response.ok) {
      throw new Error(`Sync push failed: ${response.status}`);
    }

    return (await response.json()) as SyncPushResult;
  }

  private buildHeaders(): Record<string, string> {
    if (!this.config.apiKey) {
      return {};
    }
    return { Authorization: `Bearer ${this.config.apiKey}` };
  }
}
