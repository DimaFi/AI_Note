# MVP Implementation Plan

## Milestone 1: Core + Storage
- Define domain models and provider interfaces.
- Implement SQLiteStorageProvider with attachments and text search.
- Add ChangeEvent logging for all entity mutations.

## Milestone 2: Desktop Shell
- Tree navigation: workspace -> notebooks -> pages.
- Page editor (markdown + rich text stub).
- Attachments panel for images/files/links.
- Contacts module with page linking.

## Milestone 3: AI Search
- OpenAI-compatible provider support (local LM Studio).
- Embedding pipeline for pages and contacts.
- Semantic search with fallback to text search.

## Milestone 4: Sync + Sharing
- Server-based sync provider (last-write-wins).
- Sync server endpoints with change log storage.
- Public read-only share links for pages/notebooks.

## Milestone 5: Hardening
- Encryption at rest for SQLite.
- Conflict resolution UX.
- Data migration/versioning.
- Automated tests for storage and sync.
