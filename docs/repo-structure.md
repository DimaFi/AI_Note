# Repository Structure

```
apps/
  desktop/                 Desktop shell (UI integration point)
  server/                  Sync + sharing server

packages/
  core/                    Domain models, interfaces, services
  storage-sqlite/           SQLite storage adapter (MVP)
  storage-vault/            Filesystem vault adapter (future)
  sync-local/               Local-only sync provider
  sync-server/              Server-based sync provider (MVP)
  ai-openai-compatible/     OpenAI-compatible AI provider
  sharing-public-link/      Public link sharing provider

docs/
  architecture.md           High-level architecture
  component-diagram.md      Component diagram explanation
  data-models.md            Data model definitions
  repo-structure.md         This file
  mvp-plan.md               MVP plan and milestones
```
