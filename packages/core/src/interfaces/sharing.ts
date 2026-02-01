import { ID, ShareLink, ShareResourceType } from "../domain/entities.js";

export interface SharingProvider {
  readonly id: string;
  createPublicLink(resourceType: ShareResourceType, resourceId: ID): Promise<ShareLink>;
  revokePublicLink(id: ID): Promise<void>;
  resolvePublicLink(token: string): Promise<ShareLink | null>;
  listPublicLinks(resourceType: ShareResourceType, resourceId: ID): Promise<ShareLink[]>;
}
