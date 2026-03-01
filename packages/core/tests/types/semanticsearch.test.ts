/**
 * Tests for Semantic Search types
 */

import { describe, it, expect } from 'vitest';
import type {
  ISemanticSearchProvider,
  SemanticSearchProviderConfig,
  SearchRequest,
  SearchResult,
  IndexConfig,
  Document,
} from '../../src/types/semanticsearch.js';

describe('Semantic Search Types', () => {
  describe('ISemanticSearchProvider interface', () => {
    it('should enforce required properties', () => {
      const mockProvider: ISemanticSearchProvider = {
        name: 'TestSemanticSearchProvider',
        version: '1.0.0',
        supportsHybridSearch: true,
        configure: () => {},
        search: async () => [
          {
            id: 'doc-1',
            score: 0.95,
            text: 'Sample document',
          },
        ],
        createIndex: async () => 'index-id-123',
        deleteIndex: async () => true,
        upsertDocuments: async () => true,
        validateConfig: () => true,
        healthCheck: async () => true,
      };

      expect(mockProvider.name).toBe('TestSemanticSearchProvider');
      expect(mockProvider.version).toBe('1.0.0');
      expect(mockProvider.supportsHybridSearch).toBe(true);
    });

    it('should support providers without hybrid search', () => {
      const mockProvider: ISemanticSearchProvider = {
        name: 'BasicProvider',
        version: '1.0.0',
        supportsHybridSearch: false,
        configure: () => {},
        search: async () => [],
        createIndex: async () => 'index-id',
        deleteIndex: async () => true,
        upsertDocuments: async () => true,
        validateConfig: () => true,
        healthCheck: async () => true,
      };

      expect(mockProvider.supportsHybridSearch).toBe(false);
    });
  });

  describe('SemanticSearchProviderConfig', () => {
    it('should extend AIProviderConfig with semantic search-specific options', () => {
      const config: SemanticSearchProviderConfig = {
        apiKey: 'test-key',
        indexName: 'my-index',
        embeddingModel: 'text-embedding-ada-002',
        dimensions: 1536,
      };

      expect(config.apiKey).toBe('test-key');
      expect(config.indexName).toBe('my-index');
      expect(config.embeddingModel).toBe('text-embedding-ada-002');
      expect(config.dimensions).toBe(1536);
    });

    it('should allow minimal config with just apiKey', () => {
      const minimalConfig: SemanticSearchProviderConfig = {
        apiKey: 'test-key',
      };

      expect(minimalConfig.apiKey).toBe('test-key');
      expect(minimalConfig.indexName).toBeUndefined();
      expect(minimalConfig.embeddingModel).toBeUndefined();
    });

    it('should support common embedding dimensions', () => {
      const commonDimensions = [384, 768, 1024, 1536, 3072];

      commonDimensions.forEach((dim) => {
        const config: SemanticSearchProviderConfig = {
          apiKey: 'key',
          dimensions: dim,
        };

        expect(config.dimensions).toBe(dim);
      });
    });
  });

  describe('SearchRequest', () => {
    it('should require query and indexName', () => {
      const request: SearchRequest = {
        query: 'What is semantic search?',
        indexName: 'knowledge-base',
      };

      expect(request.query).toBe('What is semantic search?');
      expect(request.indexName).toBe('knowledge-base');
    });

    it('should support all optional parameters', () => {
      const request: SearchRequest = {
        query: 'machine learning algorithms',
        indexName: 'ml-docs',
        topK: 10,
        filters: { category: 'tutorial', year: 2024 },
        includeMetadata: true,
        hybridSearch: true,
      };

      expect(request.query).toBe('machine learning algorithms');
      expect(request.indexName).toBe('ml-docs');
      expect(request.topK).toBe(10);
      expect(request.filters).toEqual({ category: 'tutorial', year: 2024 });
      expect(request.includeMetadata).toBe(true);
      expect(request.hybridSearch).toBe(true);
    });

    it('should support topK range', () => {
      const requests: SearchRequest[] = [
        { query: 'test', indexName: 'idx', topK: 1 },
        { query: 'test', indexName: 'idx', topK: 10 },
        { query: 'test', indexName: 'idx', topK: 100 },
      ];

      requests.forEach((req) => {
        expect(req.topK).toBeGreaterThan(0);
      });
    });

    it('should support complex filters', () => {
      const request: SearchRequest = {
        query: 'search query',
        indexName: 'docs',
        filters: {
          category: 'technology',
          tags: ['ai', 'ml'],
          date: { gte: '2024-01-01', lte: '2024-12-31' },
          author: { in: ['user1', 'user2'] },
        },
      };

      expect(request.filters).toBeDefined();
      expect(request.filters?.category).toBe('technology');
    });
  });

  describe('SearchResult', () => {
    it('should require id, score, and text', () => {
      const result: SearchResult = {
        id: 'doc-123',
        score: 0.92,
        text: 'Document content here',
      };

      expect(result.id).toBe('doc-123');
      expect(result.score).toBe(0.92);
      expect(result.text).toBe('Document content here');
    });

    it('should support optional metadata', () => {
      const result: SearchResult = {
        id: 'doc-456',
        score: 0.87,
        text: 'Another document',
        metadata: {
          title: 'Document Title',
          author: 'John Doe',
          date: '2024-01-15',
        },
      };

      expect(result.metadata).toBeDefined();
      expect(result.metadata?.title).toBe('Document Title');
      expect(result.metadata?.author).toBe('John Doe');
    });

    it('should validate score is between 0 and 1', () => {
      const results: SearchResult[] = [
        { id: '1', score: 0.0, text: 'test1' },
        { id: '2', score: 0.5, text: 'test2' },
        { id: '3', score: 1.0, text: 'test3' },
      ];

      results.forEach((result) => {
        expect(result.score).toBeGreaterThanOrEqual(0);
        expect(result.score).toBeLessThanOrEqual(1);
      });
    });
  });

  describe('IndexConfig', () => {
    it('should require name and dimensions', () => {
      const config: IndexConfig = {
        name: 'my-search-index',
        dimensions: 1536,
      };

      expect(config.name).toBe('my-search-index');
      expect(config.dimensions).toBe(1536);
    });

    it('should support all metric types', () => {
      const metrics: Array<'cosine' | 'euclidean' | 'dotproduct'> = [
        'cosine',
        'euclidean',
        'dotproduct',
      ];

      metrics.forEach((metric) => {
        const config: IndexConfig = {
          name: 'test-index',
          dimensions: 768,
          metric,
        };

        expect(config.metric).toBe(metric);
      });
    });

    it('should support optional metadata', () => {
      const config: IndexConfig = {
        name: 'prod-index',
        dimensions: 1536,
        metric: 'cosine',
        metadata: {
          environment: 'production',
          version: '1.0',
          createdBy: 'admin',
        },
      };

      expect(config.metadata).toBeDefined();
      expect(config.metadata?.environment).toBe('production');
    });

    it('should support common embedding dimensions', () => {
      const commonDims = [384, 768, 1024, 1536, 3072];

      commonDims.forEach((dim) => {
        const config: IndexConfig = {
          name: 'test',
          dimensions: dim,
        };

        expect(config.dimensions).toBe(dim);
      });
    });
  });

  describe('Document', () => {
    it('should require id and text', () => {
      const doc: Document = {
        id: 'doc-001',
        text: 'This is the document content',
      };

      expect(doc.id).toBe('doc-001');
      expect(doc.text).toBe('This is the document content');
    });

    it('should support optional embedding', () => {
      const doc: Document = {
        id: 'doc-002',
        text: 'Document with embedding',
        embedding: [0.1, 0.2, 0.3, 0.4, 0.5],
      };

      expect(doc.embedding).toHaveLength(5);
      expect(doc.embedding?.[0]).toBe(0.1);
    });

    it('should support optional metadata', () => {
      const doc: Document = {
        id: 'doc-003',
        text: 'Document with metadata',
        metadata: {
          title: 'Sample Document',
          category: 'tutorial',
          tags: ['ai', 'ml', 'search'],
        },
      };

      expect(doc.metadata).toBeDefined();
      expect(doc.metadata?.title).toBe('Sample Document');
    });

    it('should support all optional fields together', () => {
      const doc: Document = {
        id: 'doc-004',
        text: 'Complete document',
        embedding: new Array(1536).fill(0.1),
        metadata: {
          title: 'Full Featured Doc',
          author: 'Test Author',
        },
      };

      expect(doc.embedding).toHaveLength(1536);
      expect(doc.metadata?.title).toBe('Full Featured Doc');
    });
  });

  describe('Type Guards and Validation', () => {
    it('should validate metric types', () => {
      type Metric = IndexConfig['metric'];
      const validMetrics: Metric[] = ['cosine', 'euclidean', 'dotproduct', undefined];

      validMetrics.forEach((metric) => {
        expect(['cosine', 'euclidean', 'dotproduct', undefined]).toContain(metric);
      });
    });

    it('should validate embedding dimension consistency', () => {
      const indexConfig: IndexConfig = {
        name: 'test-index',
        dimensions: 768,
      };

      const document: Document = {
        id: 'doc-1',
        text: 'test',
        embedding: new Array(768).fill(0.1),
      };

      expect(document.embedding?.length).toBe(indexConfig.dimensions);
    });
  });

  describe('ISemanticSearchProvider methods', () => {
    it('should validate configure method signature', () => {
      const mockProvider: ISemanticSearchProvider = {
        name: 'TestProvider',
        version: '1.0.0',
        supportsHybridSearch: true,
        configure: (config: SemanticSearchProviderConfig) => {
          expect(config).toBeDefined();
          expect(config.apiKey).toBe('test-key');
        },
        search: async () => [],
        createIndex: async () => 'index-id',
        deleteIndex: async () => true,
        upsertDocuments: async () => true,
        validateConfig: () => true,
        healthCheck: async () => true,
      };

      mockProvider.configure({ apiKey: 'test-key' });
    });

    it('should validate search returns Promise<SearchResult[]>', async () => {
      const mockProvider: ISemanticSearchProvider = {
        name: 'TestProvider',
        version: '1.0.0',
        supportsHybridSearch: true,
        configure: () => {},
        search: async (request: SearchRequest) => {
          expect(request.query).toBe('test query');
          expect(request.indexName).toBe('test-index');
          return [
            {
              id: 'doc-1',
              score: 0.95,
              text: 'Highly relevant document',
              metadata: { source: 'database' },
            },
            {
              id: 'doc-2',
              score: 0.87,
              text: 'Moderately relevant document',
              metadata: { source: 'web' },
            },
          ];
        },
        createIndex: async () => 'index-id',
        deleteIndex: async () => true,
        upsertDocuments: async () => true,
        validateConfig: () => true,
        healthCheck: async () => true,
      };

      const results = await mockProvider.search({
        query: 'test query',
        indexName: 'test-index',
      });

      expect(results).toHaveLength(2);
      expect(results[0]?.score).toBe(0.95);
      expect(results[1]?.score).toBe(0.87);
    });

    it('should validate createIndex returns Promise<string>', async () => {
      const mockProvider: ISemanticSearchProvider = {
        name: 'TestProvider',
        version: '1.0.0',
        supportsHybridSearch: false,
        configure: () => {},
        search: async () => [],
        createIndex: async (config: IndexConfig) => {
          expect(config.name).toBe('new-index');
          expect(config.dimensions).toBe(1536);
          return `index-id-${config.name}`;
        },
        deleteIndex: async () => true,
        upsertDocuments: async () => true,
        validateConfig: () => true,
        healthCheck: async () => true,
      };

      const indexId = await mockProvider.createIndex({
        name: 'new-index',
        dimensions: 1536,
      });

      expect(indexId).toBe('index-id-new-index');
    });

    it('should validate deleteIndex returns Promise<boolean>', async () => {
      const mockProvider: ISemanticSearchProvider = {
        name: 'TestProvider',
        version: '1.0.0',
        supportsHybridSearch: true,
        configure: () => {},
        search: async () => [],
        createIndex: async () => 'index-id',
        deleteIndex: async (indexName: string) => {
          expect(indexName).toBe('old-index');
          return true;
        },
        upsertDocuments: async () => true,
        validateConfig: () => true,
        healthCheck: async () => true,
      };

      const deleted = await mockProvider.deleteIndex('old-index');
      expect(deleted).toBe(true);
    });

    it('should validate upsertDocuments returns Promise<boolean>', async () => {
      const mockProvider: ISemanticSearchProvider = {
        name: 'TestProvider',
        version: '1.0.0',
        supportsHybridSearch: true,
        configure: () => {},
        search: async () => [],
        createIndex: async () => 'index-id',
        deleteIndex: async () => true,
        upsertDocuments: async (indexName: string, documents: Document[]) => {
          expect(indexName).toBe('my-index');
          expect(documents).toHaveLength(2);
          return true;
        },
        validateConfig: () => true,
        healthCheck: async () => true,
      };

      const success = await mockProvider.upsertDocuments('my-index', [
        { id: 'doc-1', text: 'First document' },
        { id: 'doc-2', text: 'Second document' },
      ]);

      expect(success).toBe(true);
    });

    it('should validate validateConfig returns boolean', () => {
      const mockProvider: ISemanticSearchProvider = {
        name: 'TestProvider',
        version: '1.0.0',
        supportsHybridSearch: true,
        configure: () => {},
        search: async () => [],
        createIndex: async () => 'index-id',
        deleteIndex: async () => true,
        upsertDocuments: async () => true,
        validateConfig: (config: SemanticSearchProviderConfig) => {
          return config.apiKey !== undefined && config.apiKey.length > 0;
        },
        healthCheck: async () => true,
      };

      expect(mockProvider.validateConfig({ apiKey: 'valid-key' })).toBe(true);
      expect(mockProvider.validateConfig({ apiKey: '' })).toBe(false);
    });

    it('should validate healthCheck returns Promise<boolean>', async () => {
      const mockProvider: ISemanticSearchProvider = {
        name: 'TestProvider',
        version: '1.0.0',
        supportsHybridSearch: true,
        configure: () => {},
        search: async () => [],
        createIndex: async () => 'index-id',
        deleteIndex: async () => true,
        upsertDocuments: async () => true,
        validateConfig: () => true,
        healthCheck: async () => {
          // Simulate health check
          return true;
        },
      };

      const isHealthy = await mockProvider.healthCheck();
      expect(isHealthy).toBe(true);
    });
  });

  describe('Real-world scenarios', () => {
    it('should handle semantic search request with filters', async () => {
      const request: SearchRequest = {
        query: 'How to implement neural networks?',
        indexName: 'ml-knowledge-base',
        topK: 5,
        filters: {
          category: 'deep-learning',
          difficulty: 'intermediate',
        },
        includeMetadata: true,
      };

      expect(request.query).toContain('neural networks');
      expect(request.topK).toBe(5);
      expect(request.filters?.category).toBe('deep-learning');
    });

    it('should handle hybrid search request', () => {
      const request: SearchRequest = {
        query: 'transformer architecture',
        indexName: 'research-papers',
        topK: 10,
        hybridSearch: true,
        includeMetadata: true,
      };

      expect(request.hybridSearch).toBe(true);
      expect(request.topK).toBe(10);
    });

    it('should handle batch document upsert', () => {
      const documents: Document[] = [
        {
          id: 'paper-1',
          text: 'Attention Is All You Need paper abstract',
          embedding: new Array(768).fill(0.1),
          metadata: { year: 2017, citations: 50000 },
        },
        {
          id: 'paper-2',
          text: 'BERT paper abstract',
          embedding: new Array(768).fill(0.2),
          metadata: { year: 2018, citations: 40000 },
        },
      ];

      expect(documents).toHaveLength(2);
      expect(documents[0]?.embedding).toHaveLength(768);
      expect(documents[1]?.metadata?.year).toBe(2018);
    });

    it('should handle search results with relevance scores', () => {
      const results: SearchResult[] = [
        {
          id: 'doc-1',
          score: 0.96,
          text: 'Highly relevant',
          metadata: { rank: 1 },
        },
        {
          id: 'doc-2',
          score: 0.89,
          text: 'Very relevant',
          metadata: { rank: 2 },
        },
        {
          id: 'doc-3',
          score: 0.75,
          text: 'Moderately relevant',
          metadata: { rank: 3 },
        },
      ];

      // Verify results are sorted by score
      expect(results[0]?.score).toBeGreaterThan(results[1]?.score ?? 0);
      expect(results[1]?.score).toBeGreaterThan(results[2]?.score ?? 0);
    });
  });
});
