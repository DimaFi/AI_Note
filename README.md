# AI Note

A modular, local-first, cross-platform knowledge notebook. The goal is to keep user data on-device by default while allowing optional sync and AI features via pluggable providers.

## Local-First Philosophy

- Offline-first: the app runs fully without internet access.
- Local ownership: SQLite + attachments folder is the default store.
- Event log: every mutation is stored as a ChangeEvent for sync.
- Pluggable providers: storage, sync, AI, and sharing are replaceable.

## Architecture at a Glance

- Core domain and services live in `packages/core` and depend only on interfaces.
- Adapters implement the interfaces for storage, sync, AI, and sharing.
- Desktop app shell wires providers together.
- Sync server stores change history and serves public links.

See:
- `docs/architecture.md`
- `docs/component-diagram.md`
- `docs/data-models.md`
- `docs/mvp-plan.md`

## Storage Modules

- `@ai-note/storage-sqlite`: SQLite + attachments folder (MVP).
- `@ai-note/storage-vault`: filesystem vault (stub).

StorageProvider responsibilities:
- CRUD for workspaces, notebooks, pages, attachments, and contacts.
- Text search for offline use.
- Change log persistence.
- Embedding storage for semantic search.

## Sync Modules

- `@ai-note/sync-local`: no-op local-only mode.
- `@ai-note/sync-server`: server-based sync (MVP).

Sync is last-write-wins based on `updatedAt` timestamps. ChangeEvent entries are pushed and pulled; local storage applies them to the entity store.

## AI Modules

- `@ai-note/ai-openai-compatible`: OpenAI-compatible embeddings provider.

The SearchService uses AI embeddings when enabled and falls back to text search if unavailable.

**Local AI search:** To use a local model (e.g. Ollama) for semantic search across all notes, set in Settings: **AI base URL** to your embedding endpoint (e.g. `http://localhost:11434` for Ollama) and **AI model** to the model name. Then click **Index AI** to build the index. Search mode "Semantic" uses only embeddings; "Auto" tries semantic first and falls back to text.

## Sharing Modules

- `@ai-note/sharing-public-link`: public read-only link provider (MVP).

The server exposes a token-based endpoint for read-only page or notebook sharing.

## Extending the System

1) Implement the provider interface in `packages/core/src/interfaces`.
2) Add a new adapter package under `packages/`.
3) Register the provider in the desktop app shell.

Providers are hot-swappable because core logic depends only on interfaces.

## MVP Capabilities

- Workspace -> Notebook -> Page tree
- SQLite storage + attachments
- Basic text search
- Semantic search using local OpenAI-compatible endpoint
- Server-based sync with last-write-wins
- Public read-only share links

## Development Notes

- `apps/desktop` is a minimal shell that wires providers together.
- `apps/server` provides sync and sharing endpoints.
- Run `npm run build` after installing dependencies.

## Quickstart (GUI)

```bash
npm install
npm run start
```

Or manually:

```bash
npm run build
npm run start:server
npm run start:desktop
```

Optional env vars:
- `DB_PATH`, `ATTACHMENTS_PATH`
- `AI_BASE_URL`, `AI_MODEL`, `AI_API_KEY`
- `SYNC_BASE_URL`, `SYNC_MODE` (`server` or `local`), `SYNC_API_KEY`
- `SHARE_BASE_URL`, `SHARE_API_KEY`
- `DEVICE_ID`

## Electron Native Modules

On first GUI run, `better-sqlite3` is rebuilt for Electron automatically. If you see ABI errors,
stop any running Node/Electron processes and run:

```bash
npm run rebuild:electron
```

## GUI Overview

- Left: workspace tree (notebooks + pages).
- Workspaces can be nested; the tree shows workspaces + notebooks + pages together.
- Center: page editor + attachments + contacts + sharing.
- Right: search results.

Use the top bar for workspace switching, sync, and semantic indexing.
Use Settings to configure storage paths and sync server URLs.
