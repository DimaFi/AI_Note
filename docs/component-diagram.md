# Component Diagram

```
+---------------------+           +------------------------+
|      Desktop UI     |           |      Sync Server       |
|  Tree, Editor, etc  |           |  Sync + Public Links   |
+----------+----------+           +-----------+------------+
           |                                  |
           v                                  |
+----------+----------+           +-----------v------------+
|      Core Layer     |           |   Server Data Store    |
|  Services + Domain  |           |  Changes + Snapshots   |
+----+----+----+------+           +------------------------+
     |    |    |
     |    |    +-----------------------------+
     |    |                                  |
     v    v                                  v
+----+----+---+        +----------------+  +----------------+
| Storage    |        | Sync Provider  |  | Sharing Provider|
| Provider   |        | (Server Sync)  |  | (Public Links)  |
+----+----+--+        +--------+-------+  +--------+--------+
     |                         |                   |
     v                         |                   |
+----+------------------+      |                   |
| SQLite + Attachments  |      |                   |
+-----------------------+      |                   |
                               v                   v
                         +-----------+      +-------------+
                         | AI Provider|      | Public Link |
                         | (Local/   |      | Endpoint    |
                         | Remote)   |      +-------------+
                         +-----------+
```

## Explanation

- Desktop UI is thin and delegates all business logic to Core services.
- Core layer depends only on interfaces and is provider-agnostic.
- StorageProvider handles local persistence and text search.
- SyncProvider pushes and pulls ChangeEvent entries to the server.
- SharingProvider creates and resolves public read-only links.
- AIProvider generates embeddings for semantic search.
- Server stores change history and snapshots to serve sync and public links.
