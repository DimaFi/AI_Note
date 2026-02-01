export type ID = string;
export type Timestamp = string;

export type PageContentType = "markdown" | "richtext";

export interface Workspace {
  id: ID;
  parentWorkspaceId?: ID | null;
  name: string;
  order: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface Notebook {
  id: ID;
  workspaceId: ID;
  parentNotebookId?: ID | null;
  title: string;
  order: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface PageContent {
  type: PageContentType;
  body: string;
  formatVersion: number;
}

export interface Page {
  id: ID;
  notebookId: ID;
  title: string;
  content: PageContent;
  order: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export type AttachmentType = "image" | "file" | "link";

export interface LinkPreviewMetadata {
  title?: string;
  description?: string;
  siteName?: string;
  imageUrl?: string;
}

export interface Attachment {
  id: ID;
  pageId: ID;
  type: AttachmentType;
  filename: string;
  mimeType?: string;
  size?: number;
  storagePath?: string;
  externalUrl?: string;
  previewMetadata?: LinkPreviewMetadata;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface Contact {
  id: ID;
  displayName: string;
  email?: string;
  phone?: string;
  notes?: string;
  avatarAttachmentId?: ID;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface PageContactLink {
  pageId: ID;
  contactId: ID;
  createdAt: Timestamp;
}

export type SharePermission = "read";
export type ShareResourceType = "page" | "notebook";

export interface ShareLink {
  id: ID;
  resourceType: ShareResourceType;
  resourceId: ID;
  token: string;
  permission: SharePermission;
  createdAt: Timestamp;
  expiresAt?: Timestamp;
  revokedAt?: Timestamp;
}

export type EntityType =
  | "workspace"
  | "notebook"
  | "page"
  | "attachment"
  | "contact"
  | "share"
  | "embedding";

export type ChangeOp = "create" | "update" | "delete";

export interface ChangeEvent {
  id: ID;
  entityType: EntityType;
  entityId: ID;
  op: ChangeOp;
  data?: Record<string, unknown>;
  timestamp: Timestamp;
  deviceId: ID;
}

export interface EmbeddingRecord {
  id: ID;
  entityType: EntityType;
  entityId: ID;
  providerId: string;
  vector: number[];
  updatedAt: Timestamp;
}

export type TreeNodeType = "workspace" | "notebook" | "page";

export interface TreeNode {
  id: ID;
  type: TreeNodeType;
  title: string;
  parentId?: ID | null;
  workspaceId?: ID;
  order: number;
  hasChildren: boolean;
}
