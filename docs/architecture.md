# AnyAI Architecture

## System Overview

```mermaid
graph TB
    subgraph "Application Layer"
        APP[Your Application]
    end

    subgraph "AnyAI Framework"
        ORCH[Orchestrator<br/>Provider Selection & Fallback]
        REG[Capabilities Registry<br/>JSON-based Metadata]

        subgraph "Provider Packages"
            LLM[LLM Providers<br/>14 packages]
            IMG[Image Providers<br/>6 packages]
            VID[Video Providers<br/>6 packages]
            TTS[TTS/Audio Providers<br/>6 packages]
            MUS[Music Providers<br/>3 packages]
            TRN[Translation Providers<br/>4 packages]
            MOD[Moderation Providers<br/>3 packages]
            DOC[Document AI Providers<br/>3 packages]
            SEM[Semantic Search<br/>3 packages]
            COD[Code Generation<br/>10 packages]
        end

        subgraph "Utility Packages"
            EMB[Embeddings<br/>4 providers]
            TRA[Transcription<br/>4 providers]
            BEN[Benchmarks<br/>Performance Suite]
        end

        CORE[Core<br/>Interfaces & Types]
    end

    subgraph "External APIs"
        API1[Anthropic API]
        API2[OpenAI API]
        API3[Google AI API]
        API4[AWS APIs]
        API5[Azure APIs]
        APIX[...50+ APIs]
    end

    APP --> ORCH
    APP --> LLM
    APP --> IMG
    APP --> EMB
    ORCH --> REG
    ORCH --> LLM
    ORCH --> IMG
    LLM --> CORE
    IMG --> CORE
    VID --> CORE
    TTS --> CORE
    MUS --> CORE
    TRN --> CORE
    MOD --> CORE
    DOC --> CORE
    SEM --> CORE
    COD --> CORE
    EMB --> CORE
    TRA --> CORE
    LLM --> API1
    LLM --> API2
    LLM --> API3
    LLM --> API4
    LLM --> API5
    LLM --> APIX
```

## Package Architecture

```mermaid
graph LR
    subgraph "Provider Package (e.g., @anyai/claude)"
        SRC[src/<br/>ClaudeProvider.ts]
        IDX[src/<br/>index.ts]
    end

    subgraph "Capabilities Package (e.g., @anyai/claude-capabilities)"
        MAN[capabilities/<br/>manifest.json]
        MOD[capabilities/<br/>models.json]
        PRI[capabilities/<br/>pricing.json]
        FEA[capabilities/<br/>features.json]
        I18N[capabilities/<br/>i18n/en,fi,sv.json]
        CAPSRC[src/<br/>ClaudeCapabilities.ts]
    end

    subgraph "@anyai/core"
        ILLM[ILLMProvider]
        IIMG[IImageProvider]
        ITTS[ITTSProvider]
        ICOD[ICodeGenProvider]
        IEMB[IEmbeddingsProvider]
        ITRN[ITranscriptionProvider]
        ERR[AIProviderError]
        CREG[CapabilitiesRegistry]
    end

    SRC -->|implements| ILLM
    SRC -->|throws| ERR
    CAPSRC -->|uses| CREG
    CAPSRC -->|reads| MAN
    CAPSRC -->|reads| MOD
```

## Request Flow

```mermaid
sequenceDiagram
    participant App as Application
    participant Prov as Provider
    participant Core as @anyai/core
    participant API as External API

    App->>Prov: configure(config)
    Prov->>Prov: validateConfig()

    App->>Prov: sendMessage(request)
    Prov->>Prov: Validate input
    Prov->>Prov: Build API request
    Prov->>API: fetch() with AbortSignal.timeout()

    alt Success
        API-->>Prov: 200 OK + Response body
        Prov->>Prov: Parse & transform response
        Prov-->>App: Typed response object
    end

    alt Error
        API-->>Prov: Error response (4xx/5xx)
        Prov->>Core: new AIProviderError(message, code, status)
        Core-->>App: throw AIProviderError
    end

    alt Timeout
        Note over Prov,API: AbortSignal.timeout() triggers
        Prov->>Core: new AIProviderError(message, 'TIMEOUT')
        Core-->>App: throw AIProviderError
    end
```

## Orchestrator Flow

```mermaid
sequenceDiagram
    participant App as Application
    participant Orch as Orchestrator
    participant Reg as CapabilitiesRegistry
    participant P1 as Primary Provider
    participant P2 as Fallback Provider

    App->>Orch: selectProvider(criteria)
    Orch->>Reg: getCapabilities()
    Reg-->>Orch: Provider capabilities
    Orch->>Orch: Score & rank providers
    Orch-->>App: Selected provider

    App->>P1: sendMessage(request)

    alt Success
        P1-->>App: Response
    end

    alt Primary fails
        P1-->>App: AIProviderError
        App->>Orch: selectFallback()
        Orch-->>App: Fallback provider
        App->>P2: sendMessage(request)
        P2-->>App: Response
    end
```

## Capabilities Registry

```mermaid
graph TB
    subgraph "Capabilities Registry"
        REG[CapabilitiesRegistry.get<br/>provider, language]
    end

    subgraph "Capabilities JSON Files"
        M[manifest.json<br/>name, version, provider]
        MD[models.json<br/>available models, specs]
        P[pricing.json<br/>costs per token/request]
        F[features.json<br/>feature flags]
        I18[i18n/*.json<br/>translations]
    end

    subgraph "Output"
        AI[getAIReadableDescription<br/>Machine-readable metadata]
        HR[getHumanReadableDescription<br/>Localized for users]
        DEP[checkDeprecation<br/>Outdated model warnings]
        MOD2[listModels<br/>Available model list]
        PRI2[estimateCost<br/>Token cost calculation]
    end

    REG --> M
    REG --> MD
    REG --> P
    REG --> F
    REG --> I18
    REG --> AI
    REG --> HR
    REG --> DEP
    REG --> MOD2
    REG --> PRI2
```

## Monorepo Structure

```
anyai/
+-- package.json              # Root workspace config
+-- pnpm-workspace.yaml       # pnpm workspaces
+-- tsconfig.json              # Root TypeScript config (strict)
+-- eslint.config.mjs          # ESLint configuration
+-- .prettierrc.json            # Prettier configuration
+-- packages/
|   +-- core/                  # @anyai/core
|   |   +-- src/types/         # All interfaces (ILLMProvider, etc.)
|   |   +-- src/registry/      # CapabilitiesRegistry
|   +-- claude/                # @anyai/claude
|   |   +-- src/               # ClaudeProvider.ts
|   |   +-- tests/             # ClaudeProvider.test.ts
|   +-- claude-capabilities/   # @anyai/claude-capabilities
|   |   +-- capabilities/      # JSON metadata files
|   |   +-- src/               # ClaudeCapabilities.ts
|   +-- openai/                # @anyai/openai
|   +-- openai-capabilities/   # @anyai/openai-capabilities
|   +-- ...                    # 110+ packages total
|   +-- orchestrator/          # @anyai/orchestrator
|   +-- embeddings/            # @anyai/embeddings
|   +-- transcription/         # @anyai/transcription
|   +-- benchmarks/            # @anyai/benchmarks
+-- docs/                      # Documentation
+-- LICENSE                    # MIT License
+-- CONTRIBUTING.md            # Contribution guidelines
+-- CODE_OF_CONDUCT.md         # Community guidelines
+-- CHANGELOG.md               # Version changelog
+-- SECURITY.md                # Security policy
```

## Technology Stack

| Component       | Technology            | Version           |
| --------------- | --------------------- | ----------------- |
| Language        | TypeScript            | 5.x (strict mode) |
| Runtime         | Node.js               | >= 18.0.0         |
| Package Manager | pnpm                  | >= 8.0.0          |
| Test Framework  | Vitest                | 2.x               |
| Linting         | ESLint                | 8.x               |
| Formatting      | Prettier              | 3.x               |
| Git Hooks       | Husky                 | 8.x               |
| HTTP            | Native fetch()        | Built-in          |
| Timeout         | AbortSignal.timeout() | Built-in          |

## Design Principles

1. **Modality-Specific Interfaces** - Each AI modality (LLM, Image, TTS, etc.) has its own interface rather than one generic interface
2. **Self-Describing** - Providers describe their capabilities via JSON metadata, readable by both humans and AI systems
3. **No SDK Dependencies** - All providers use native `fetch()` instead of provider SDK packages
4. **Fail-Safe** - All fetch calls include `AbortSignal.timeout()` and proper error handling
5. **Type-Safe** - TypeScript strict mode with no `any` types
6. **Independent Packages** - Each provider is a separate npm package that can be installed individually
7. **Consistent API** - All providers follow the same configure/execute/healthCheck pattern
