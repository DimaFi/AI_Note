# Data Models

## Core Entities

- Workspace: hierarchical container for notebooks and sub-workspaces
- Notebook: hierarchical folders (parentNotebookId optional)
- Page: content node with markdown or rich text
- Attachment: image, file, or external link metadata
- Contact: first-class entity, linked to pages
- ShareLink: public read-only link for page or notebook
- ChangeEvent: append-only change log entry for sync
- EmbeddingRecord: stored embedding vector for semantic search

## Relational Schema (SQLite)

```
workspaces
- id TEXT PRIMARY KEY
- parent_workspace_id TEXT NULL
- name TEXT
- order_index INTEGER
- created_at TEXT
- updated_at TEXT

notebooks
- id TEXT PRIMARY KEY
- workspace_id TEXT
- parent_notebook_id TEXT NULL
- title TEXT
- order_index INTEGER
- created_at TEXT
- updated_at TEXT

pages
- id TEXT PRIMARY KEY
- notebook_id TEXT
- title TEXT
- content_type TEXT   -- markdown | richtext
- content_body TEXT
- content_format_version INTEGER
- order_index INTEGER
- created_at TEXT
- updated_at TEXT

attachments
- id TEXT PRIMARY KEY
- page_id TEXT
- type TEXT            -- image | file | link
- filename TEXT
- mime_type TEXT
- size INTEGER
- storage_path TEXT
- external_url TEXT
- preview_metadata TEXT  -- JSON
- created_at TEXT
- updated_at TEXT

contacts
- id TEXT PRIMARY KEY
- display_name TEXT
- email TEXT
- phone TEXT
- notes TEXT
- avatar_attachment_id TEXT
- created_at TEXT
- updated_at TEXT

page_contacts
- page_id TEXT
- contact_id TEXT
- created_at TEXT
- PRIMARY KEY (page_id, contact_id)

share_links
- id TEXT PRIMARY KEY
- resource_type TEXT   -- page | notebook
- resource_id TEXT
- token TEXT UNIQUE
- permission TEXT      -- read
- created_at TEXT
- expires_at TEXT NULL
- revoked_at TEXT NULL

changes
- id TEXT PRIMARY KEY
- entity_type TEXT
- entity_id TEXT
- op TEXT              -- create | update | delete
- data TEXT            -- JSON snapshot
- timestamp TEXT
- device_id TEXT
- acknowledged INTEGER

embeddings
- id TEXT PRIMARY KEY
- entity_type TEXT
- entity_id TEXT
- provider_id TEXT
- vector TEXT          -- JSON array
- updated_at TEXT
```

## Notes

- Updated timestamps enable last-write-wins conflict resolution.
- The change log acts as the sync source of truth.
- Embeddings are stored locally to keep semantic search offline.
