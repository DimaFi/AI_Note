# Architecture Overview

AI Note is a local-first, offline-capable knowledge notebook. The core is built around a strict separation of concerns:

- Core domain (entities, use cases, change log)
- Storage adapters (SQLite, filesystem vault, future cloud)
- Sync engine + sync adapters (local-only, server-based)
- AI providers (local OpenAI-compatible, remote APIs)
- Sharing providers (public read-only links, future invites)
- UI (tree navigation, editor, contacts, search)

## Core Principles

- Local-first: all state lives on the device by default.
- Event log: every user-facing mutation is appended to a change log.
- Provider abstractions: core logic talks to interfaces, not implementations.
- Extensibility: storage, sync, AI, and sharing can be swapped at runtime.
- Security: encryption at rest for local DBs, TLS for network transport.

## Data Flow

1) Create or edit content
- UI calls Core services (NoteService, SearchService).
- Core writes entities to StorageProvider and appends ChangeEvent entries.

2) Sync
- SyncEngine reads unacknowledged changes from StorageProvider.
- SyncProvider pushes to remote server, then pulls remote changes.
- SyncEngine applies last-write-wins conflict resolution.

3) Search
- Text search is handled by StorageProvider.
- Semantic search uses AIProvider to embed queries and content.
- Embeddings are stored in the storage adapter and queried locally.

4) Sharing
- SharingProvider creates read-only public links.
- Server exposes minimal page/notebook content via token.

## Runtime Modules

- Core: pure domain and service logic.
- Adapter layer: SQLite storage, OpenAI-compatible AI, server sync, public sharing.
- UI: desktop app shell (tree, editor, contacts, search).
- Server: sync and public-link endpoints (MVP).

## Encryption

- Local data is encrypted at rest via a CryptoProvider abstraction.
- Transport uses TLS between desktop app and sync server.
