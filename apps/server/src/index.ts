import express from "express";
import type { Request, Response } from "express";
import Database from "better-sqlite3";
import fs from "node:fs";
import { createId } from "@ai-note/core";

const dbPath = process.env.AI_NOTE_SERVER_DB ?? "./server.db";
const port = Number(process.env.PORT ?? 4242);

const db = new Database(dbPath);
const schema = fs.readFileSync(new URL("./schema.sql", import.meta.url), "utf8");
db.exec(schema);

const app = express();
app.use(express.json({ limit: "10mb" }));

app.get("/health", (_req: Request, res: Response) => {
  res.json({ ok: true });
});

app.post("/sync/push", (req: Request, res: Response) => {
  const { deviceId, changes } = req.body as {
    deviceId: string;
    changes: Array<any>;
  };

  if (!deviceId || !Array.isArray(changes)) {
    res.status(400).json({ error: "Invalid payload" });
    return;
  }

  const insertChange = db.prepare(
    "INSERT OR IGNORE INTO changes (id, entity_type, entity_id, op, data, timestamp, device_id) VALUES (?, ?, ?, ?, ?, ?, ?)"
  );

  const upsertWorkspace = db.prepare(
    "INSERT INTO workspaces (id, parent_workspace_id, name, order_index, created_at, updated_at) " +
      "VALUES (?, ?, ?, ?, ?, ?) " +
      "ON CONFLICT(id) DO UPDATE SET parent_workspace_id = excluded.parent_workspace_id, name = excluded.name, " +
      "order_index = excluded.order_index, updated_at = excluded.updated_at"
  );

  const upsertNotebook = db.prepare(
    "INSERT INTO notebooks (id, workspace_id, parent_notebook_id, title, order_index, created_at, updated_at) " +
      "VALUES (?, ?, ?, ?, ?, ?, ?) " +
      "ON CONFLICT(id) DO UPDATE SET title = excluded.title, parent_notebook_id = excluded.parent_notebook_id, " +
      "order_index = excluded.order_index, updated_at = excluded.updated_at"
  );

  const upsertPage = db.prepare(
    "INSERT INTO pages (id, notebook_id, title, content_type, content_body, content_format_version, order_index, created_at, updated_at) " +
      "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) " +
      "ON CONFLICT(id) DO UPDATE SET title = excluded.title, content_type = excluded.content_type, " +
      "content_body = excluded.content_body, content_format_version = excluded.content_format_version, " +
      "order_index = excluded.order_index, updated_at = excluded.updated_at"
  );

  const deleteWorkspace = db.prepare("DELETE FROM workspaces WHERE id = ?");
  const deleteNotebook = db.prepare("DELETE FROM notebooks WHERE id = ?");
  const deletePage = db.prepare("DELETE FROM pages WHERE id = ?");

  const tx = db.transaction((items: Array<any>) => {
    for (const change of items) {
      insertChange.run(
        change.id,
        change.entityType,
        change.entityId,
        change.op,
        change.data ? JSON.stringify(change.data) : null,
        change.timestamp,
        deviceId
      );

      if (change.entityType === "workspace") {
        if (change.op === "delete") {
          deleteWorkspace.run(change.entityId);
        } else if (change.data) {
          const workspace = change.data;
          upsertWorkspace.run(
            workspace.id,
            workspace.parentWorkspaceId ?? null,
            workspace.name,
            workspace.order,
            workspace.createdAt,
            workspace.updatedAt
          );
        }
      }

      if (change.entityType === "notebook") {
        if (change.op === "delete") {
          deleteNotebook.run(change.entityId);
        } else if (change.data) {
          const notebook = change.data;
          upsertNotebook.run(
            notebook.id,
            notebook.workspaceId,
            notebook.parentNotebookId ?? null,
            notebook.title,
            notebook.order,
            notebook.createdAt,
            notebook.updatedAt
          );
        }
      }

      if (change.entityType === "page") {
        if (change.op === "delete") {
          deletePage.run(change.entityId);
        } else if (change.data) {
          const page = change.data;
          upsertPage.run(
            page.id,
            page.notebookId,
            page.title,
            page.content.type,
            page.content.body,
            page.content.formatVersion,
            page.order,
            page.createdAt,
            page.updatedAt
          );
        }
      }
    }
  });

  tx(changes);

  res.json({
    acknowledgedIds: changes.map((change) => change.id)
  });
});

app.get("/sync/pull", (req: Request, res: Response) => {
  const cursor = typeof req.query.cursor === "string" ? req.query.cursor : undefined;
  const deviceId = typeof req.query.deviceId === "string" ? req.query.deviceId : "";

  const rows = cursor
    ? db
        .prepare(
          "SELECT * FROM changes WHERE timestamp > ? AND device_id != ? ORDER BY timestamp"
        )
        .all(cursor, deviceId)
    : db
        .prepare("SELECT * FROM changes WHERE device_id != ? ORDER BY timestamp")
        .all(deviceId);

  const changes = rows.map((row: any) => ({
    id: row.id as string,
    entityType: row.entity_type as string,
    entityId: row.entity_id as string,
    op: row.op as string,
    data: row.data ? (JSON.parse(row.data as string) as Record<string, unknown>) : undefined,
    timestamp: row.timestamp as string,
    deviceId: row.device_id as string
  }));

  const newCursor = changes.length > 0
    ? changes[changes.length - 1].timestamp
    : cursor ?? new Date().toISOString();

  res.json({
    changes,
    cursor: { value: newCursor }
  });
});

app.post("/share", (req: Request, res: Response) => {
  const { resourceType, resourceId } = req.body as {
    resourceType: string;
    resourceId: string;
  };

  if (!resourceType || !resourceId) {
    res.status(400).json({ error: "Invalid payload" });
    return;
  }

  const link = {
    id: createId(),
    resourceType,
    resourceId,
    token: createId(),
    permission: "read",
    createdAt: new Date().toISOString()
  };

  db.prepare(
    "INSERT INTO share_links (id, resource_type, resource_id, token, permission, created_at, expires_at, revoked_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
  ).run(
    link.id,
    link.resourceType,
    link.resourceId,
    link.token,
    link.permission,
    link.createdAt,
    null,
    null
  );

  res.json(link);
});

app.get("/share", (req: Request, res: Response) => {
  const resourceType = typeof req.query.resourceType === "string" ? req.query.resourceType : "";
  const resourceId = typeof req.query.resourceId === "string" ? req.query.resourceId : "";

  const rows = db
    .prepare("SELECT * FROM share_links WHERE resource_type = ? AND resource_id = ?")
    .all(resourceType, resourceId);

  res.json(rows.map((row: any) => ({
    id: row.id as string,
    resourceType: row.resource_type as string,
    resourceId: row.resource_id as string,
    token: row.token as string,
    permission: row.permission as string,
    createdAt: row.created_at as string,
    expiresAt: row.expires_at as string | null,
    revokedAt: row.revoked_at as string | null
  })));
});

app.delete("/share/:id", (req: Request, res: Response) => {
  db.prepare("UPDATE share_links SET revoked_at = ? WHERE id = ?")
    .run(new Date().toISOString(), req.params.id);
  res.status(204).end();
});

app.get("/share/resolve/:token", (req: Request, res: Response) => {
  const row = db.prepare("SELECT * FROM share_links WHERE token = ?").get(req.params.token) as any;
  if (!row) {
    res.status(404).json({ error: "Not found" });
    return;
  }

  if (row.revoked_at) {
    res.status(410).json({ error: "Revoked" });
    return;
  }

  res.json({
    id: row.id as string,
    resourceType: row.resource_type as string,
    resourceId: row.resource_id as string,
    token: row.token as string,
    permission: row.permission as string,
    createdAt: row.created_at as string,
    expiresAt: row.expires_at as string | null,
    revokedAt: row.revoked_at as string | null
  });
});

app.get("/share/public/:token", (req: Request, res: Response) => {
  const link = db.prepare("SELECT * FROM share_links WHERE token = ?").get(req.params.token) as any;
  if (!link) {
    res.status(404).json({ error: "Not found" });
    return;
  }

  if (link.revoked_at) {
    res.status(410).json({ error: "Revoked" });
    return;
  }

  if (link.resource_type === "page") {
    const page = db.prepare("SELECT * FROM pages WHERE id = ?").get(link.resource_id) as any;
    res.json({
      link,
      resource: page
    });
    return;
  }

  if (link.resource_type === "notebook") {
    const notebook = db.prepare("SELECT * FROM notebooks WHERE id = ?").get(link.resource_id) as any;
    const pages = db.prepare("SELECT * FROM pages WHERE notebook_id = ? ORDER BY order_index").all(link.resource_id) as any[];
    res.json({
      link,
      resource: { notebook, pages }
    });
    return;
  }

  res.status(400).json({ error: "Unsupported resource" });
});

app.listen(port, () => {
  console.log(`AI Note server listening on ${port}`);
});
