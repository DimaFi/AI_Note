import { AIProvider, AIProviderMetadata } from "@ai-note/core";

export interface OpenAICompatibleConfig {
  baseUrl: string;
  apiKey?: string;
  model: string;
}

export class OpenAICompatibleProvider implements AIProvider {
  readonly metadata: AIProviderMetadata;
  private readonly config: OpenAICompatibleConfig;

  constructor(config: OpenAICompatibleConfig) {
    this.config = config;
    this.metadata = {
      id: "openai-compatible",
      label: "OpenAI Compatible",
      supportsEmbeddings: true
    };
  }

  async isAvailable(): Promise<boolean> {
    try {
      const response = await fetch(`${this.config.baseUrl}/v1/models`, {
        headers: this.buildHeaders()
      });
      return response.ok;
    } catch {
      return false;
    }
  }

  async embed(texts: string[]): Promise<number[][]> {
    const response = await fetch(`${this.config.baseUrl}/v1/embeddings`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...this.buildHeaders()
      },
      body: JSON.stringify({
        model: this.config.model,
        input: texts
      })
    });

    if (!response.ok) {
      throw new Error(`Embedding request failed: ${response.status}`);
    }

    const payload = (await response.json()) as {
      data: Array<{ embedding: number[] }>;
    };

    return payload.data.map((item) => item.embedding);
  }

  private buildHeaders(): Record<string, string> {
    if (!this.config.apiKey) {
      return {};
    }
    return { Authorization: `Bearer ${this.config.apiKey}` };
  }
}
