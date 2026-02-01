export interface AIProviderMetadata {
  id: string;
  label: string;
  supportsEmbeddings: boolean;
}

export interface AIProvider {
  readonly metadata: AIProviderMetadata;
  isAvailable(): Promise<boolean>;
  embed(texts: string[]): Promise<number[][]>;
}

export interface SemanticSearchQuery {
  query: string;
  limit?: number;
}

export interface SemanticSearchResult {
  entityId: string;
  score: number;
}
