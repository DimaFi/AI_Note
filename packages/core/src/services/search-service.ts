import { AIProvider } from "../interfaces/ai.js";
import { StorageProvider, TextSearchResult } from "../interfaces/storage.js";
import { EntityType } from "../domain/entities.js";

export type SearchMode = "auto" | "semantic" | "text";

export interface SearchHit {
  entityType: EntityType;
  entityId: string;
  score?: number;
  snippet?: string;
}

export class SearchService {
  private readonly aiProvider?: AIProvider;
  private readonly storage: StorageProvider;

  constructor(storage: StorageProvider, aiProvider?: AIProvider) {
    this.storage = storage;
    this.aiProvider = aiProvider;
  }

  async search(query: string, mode: SearchMode = "auto"): Promise<SearchHit[]> {
    const trimmed = query.trim();
    if (!trimmed) {
      return [];
    }

    if (mode !== "text" && this.aiProvider) {
      const available = await this.aiProvider.isAvailable();
      if (available) {
        const [vector] = await this.aiProvider.embed([trimmed]);
        const semantic = await this.storage.queryEmbedding(vector, 20);
        if (semantic.length > 0 || mode === "semantic") {
          return semantic.map((record) => ({
            entityType: record.entityType,
            entityId: record.entityId,
            score: 1
          }));
        }
      }
    }

    const textResults = await this.storage.searchText(trimmed, { limit: 50 });
    return textResults.map((result) => this.toSearchHit(result));
  }

  private toSearchHit(result: TextSearchResult): SearchHit {
    return {
      entityType: result.entityType,
      entityId: result.entityId,
      score: result.score,
      snippet: result.snippet
    };
  }
}
