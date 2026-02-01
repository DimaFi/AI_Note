import { ShareLink, ShareResourceType } from "@ai-note/core";
import { SharingProvider } from "@ai-note/core";

export interface PublicLinkSharingConfig {
  baseUrl: string;
  apiKey?: string;
}

export class PublicLinkSharingProvider implements SharingProvider {
  readonly id = "public-link";
  private readonly config: PublicLinkSharingConfig;

  constructor(config: PublicLinkSharingConfig) {
    this.config = config;
  }

  async createPublicLink(resourceType: ShareResourceType, resourceId: string): Promise<ShareLink> {
    const response = await fetch(`${this.config.baseUrl}/share`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...this.buildHeaders()
      },
      body: JSON.stringify({ resourceType, resourceId })
    });

    if (!response.ok) {
      throw new Error(`Share create failed: ${response.status}`);
    }

    return (await response.json()) as ShareLink;
  }

  async revokePublicLink(id: string): Promise<void> {
    const response = await fetch(`${this.config.baseUrl}/share/${id}`, {
      method: "DELETE",
      headers: this.buildHeaders()
    });

    if (!response.ok) {
      throw new Error(`Share revoke failed: ${response.status}`);
    }
  }

  async resolvePublicLink(token: string): Promise<ShareLink | null> {
    const response = await fetch(`${this.config.baseUrl}/share/resolve/${token}`, {
      headers: this.buildHeaders()
    });

    if (response.status === 404) {
      return null;
    }

    if (!response.ok) {
      throw new Error(`Share resolve failed: ${response.status}`);
    }

    return (await response.json()) as ShareLink;
  }

  async listPublicLinks(resourceType: ShareResourceType, resourceId: string): Promise<ShareLink[]> {
    const url = new URL(`${this.config.baseUrl}/share`);
    url.searchParams.set("resourceType", resourceType);
    url.searchParams.set("resourceId", resourceId);

    const response = await fetch(url.toString(), {
      headers: this.buildHeaders()
    });

    if (!response.ok) {
      throw new Error(`Share list failed: ${response.status}`);
    }

    return (await response.json()) as ShareLink[];
  }

  private buildHeaders(): Record<string, string> {
    if (!this.config.apiKey) {
      return {};
    }
    return { Authorization: `Bearer ${this.config.apiKey}` };
  }
}
