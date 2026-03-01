# Contributing to AnyAI

Thank you for your interest in contributing to AnyAI! This document provides guidelines and instructions for contributing.

## Table of Contents

- [Code of Conduct](#code-of-conduct)
- [Getting Started](#getting-started)
- [Development Setup](#development-setup)
- [Project Structure](#project-structure)
- [Development Workflow](#development-workflow)
- [Coding Standards](#coding-standards)
- [Testing](#testing)
- [Pull Request Process](#pull-request-process)
- [Adding a New Provider](#adding-a-new-provider)

## Code of Conduct

This project adheres to a [Code of Conduct](CODE_OF_CONDUCT.md). By participating, you are expected to uphold this code. Please report unacceptable behavior to the maintainers.

## Getting Started

1. Fork the repository
2. Clone your fork locally
3. Create a feature branch from `master`
4. Make your changes
5. Submit a pull request

## Development Setup

### Prerequisites

- Node.js >= 18.0.0
- pnpm >= 8.0.0
- TypeScript 5.x

### Installation

```bash
# Clone the repository
git clone https://github.com/anyai/anyai.git
cd anyai

# Install dependencies
pnpm install

# Build all packages
pnpm build

# Run all tests
pnpm test
```

## Project Structure

```
packages/
  core/                    # @anyai/core - Core interfaces and types
  [provider]/              # Provider implementation (e.g., claude, openai)
  [provider]-capabilities/ # Provider capabilities metadata
  orchestrator/            # @anyai/orchestrator - Intelligent provider selection
  embeddings/              # @anyai/embeddings - Unified embeddings API
  transcription/           # @anyai/transcription - Unified transcription API
  benchmarks/              # @anyai/benchmarks - Performance benchmarking
```

Each provider package follows this structure:

```
packages/[provider]/
  src/
    [Provider]Provider.ts  # Main provider implementation
    index.ts               # Public exports
  tests/
    [Provider]Provider.test.ts  # Tests
  capabilities/
    manifest.json          # Provider metadata
    models.json            # Available models
    pricing.json           # Pricing information
    features.json          # Feature flags
    i18n/                  # Translations (en, fi, sv)
  package.json
  tsconfig.json
  README.md
```

## Development Workflow

### TDD (Test-Driven Development)

All development follows TDD methodology:

1. **RED**: Write a failing test first
2. **GREEN**: Write the minimum code to make the test pass
3. **REFACTOR**: Improve the code while keeping tests green

### Commands

```bash
# Build all packages
pnpm build

# Run all tests
pnpm test

# Run tests with coverage
pnpm test:coverage

# Lint all packages
pnpm lint

# Fix linting issues
pnpm lint:fix

# Format code
pnpm format

# Run specific package tests
cd packages/[package-name]
pnpm test

# Run tests in watch mode
cd packages/[package-name]
pnpm test:watch
```

## Coding Standards

### TypeScript

- **Strict mode**: All code must compile with TypeScript strict mode
- **No `any` type**: Use proper types instead of `any` or `unknown`
- **Explicit return types**: All public functions must have explicit return types
- **String concatenation**: Use `+` operator, never template literals (backticks)
- **Async/await**: Use async/await, no synchronous filesystem operations

### Naming Conventions

| Type              | Convention       | Example             |
| ----------------- | ---------------- | ------------------- |
| Classes           | PascalCase       | `ClaudeProvider`    |
| Interfaces        | IPascalCase      | `ILLMProvider`      |
| Methods/Functions | camelCase        | `sendMessage`       |
| Constants         | UPPER_SNAKE_CASE | `DEFAULT_TIMEOUT`   |
| Files             | PascalCase       | `ClaudeProvider.ts` |

### Documentation

- JSDoc comments on all public APIs
- Include `@param`, `@returns`, and `@throws` tags
- Keep descriptions clear and concise

### Error Handling

- Use `AIProviderError` from `@anyai/core` for all provider errors
- Include meaningful error messages
- Include HTTP status codes when applicable
- Never swallow errors silently

## Testing

### Requirements

- **Minimum 80% code coverage** for all packages
- **No mocks or stubs**: Use real HTTP requests (with test API keys)
- **Integration tests**: Test actual API endpoints
- All tests must pass before submitting a PR

### Test Structure

```typescript
import { describe, it, expect, beforeEach } from 'vitest';

describe('ProviderName', () => {
  describe('configure', () => {
    it('should configure with valid config', () => {
      // Test implementation
    });

    it('should throw on invalid config', () => {
      // Test implementation
    });
  });

  describe('methodName', () => {
    // Method-specific tests
  });
});
```

## Pull Request Process

1. **Update tests**: All changes must include appropriate tests
2. **Update documentation**: Update JSDoc, README, and any affected docs
3. **Run the full test suite**: `pnpm test` must pass with 0 failures
4. **Run linting**: `pnpm lint` must pass with 0 errors
5. **Run build**: `pnpm build` must succeed
6. **Update CHANGELOG**: Add entry under "Unreleased" section
7. **Create PR**: Use a descriptive title and fill out the PR template

### PR Title Format

```
feat: Add [provider-name] provider
fix: Fix [issue] in [package-name]
docs: Update [document-name]
test: Add tests for [feature]
refactor: Refactor [component]
```

## Adding a New Provider

### 1. Create the Provider Package

```bash
mkdir -p packages/[provider-name]/src
mkdir -p packages/[provider-name]/tests
```

### 2. Create package.json

Use an existing provider's package.json as a template. Required fields:

- `name`: `@anyai/[provider-name]`
- `dependencies`: Must include `@anyai/core`
- `publishConfig`: `{ "access": "public" }`

### 3. Implement the Provider

- Implement the appropriate interface from `@anyai/core`
- Follow the existing provider patterns
- Use `fetch()` for HTTP requests (no SDK packages)
- Include `AbortSignal.timeout()` on all fetch calls

### 4. Create Capabilities Package

```bash
mkdir -p packages/[provider-name]-capabilities/capabilities/i18n
```

Create the required JSON files:

- `manifest.json` - Provider metadata
- `models.json` - Available models
- `pricing.json` - Pricing information
- `features.json` - Feature flags
- `i18n/en.json` - English translations
- `i18n/fi.json` - Finnish translations
- `i18n/sv.json` - Swedish translations

### 5. Write Tests

- Write tests FIRST (TDD)
- Achieve minimum 80% coverage
- Test all public methods
- Test error handling
- Test configuration validation

### 6. Documentation

- Create README.md for both packages
- Include JSDoc on all public APIs
- Update the main README.md package list

## Questions?

If you have questions, please open a GitHub issue or start a discussion.

Thank you for contributing to AnyAI!
