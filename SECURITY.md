# Security Policy

## Supported Versions

| Version | Supported |
| ------- | --------- |
| 1.x.x   | Yes       |
| < 1.0   | No        |

## Reporting a Vulnerability

If you discover a security vulnerability in AnyAI, please report it responsibly.

### How to Report

1. **Do NOT** open a public GitHub issue for security vulnerabilities
2. Email the maintainers with details of the vulnerability
3. Include steps to reproduce the issue
4. Allow reasonable time for a fix before public disclosure

### What to Include

- Type of vulnerability
- Full path of the affected source file(s)
- Location of the affected source code (tag/branch/commit or direct URL)
- Step-by-step instructions to reproduce the issue
- Impact of the vulnerability

### Response Timeline

- **Acknowledgment**: Within 48 hours
- **Initial assessment**: Within 1 week
- **Fix release**: Within 2 weeks for critical issues

## Security Best Practices for Users

### API Key Management

- **Never** commit API keys to source control
- Use environment variables for all API keys
- Use `.env` files locally (add to `.gitignore`)
- Rotate keys regularly
- Use the minimum required permissions for each key

### Example: Secure Configuration

```typescript
import { ClaudeProvider } from '@anyai/claude';

const provider = new ClaudeProvider();
provider.configure({
  apiKey: process.env.ANTHROPIC_API_KEY!,
  timeout: 30000,
});
```

### Request Timeouts

All AnyAI providers include `AbortSignal.timeout()` on fetch requests to prevent hanging connections. The default timeout is 30 seconds. You can configure this per-provider:

```typescript
provider.configure({
  apiKey: process.env.API_KEY!,
  timeout: 60000, // 60 seconds
});
```

### Input Validation

All providers validate input before making API calls. Invalid configurations throw `AIProviderError` with descriptive error codes.

## Security Measures in AnyAI

- **No credential logging**: API keys are never logged or exposed in error messages
- **Request timeouts**: All HTTP requests use `AbortSignal.timeout()` to prevent DoS
- **Input validation**: All user inputs are validated before API calls
- **Type safety**: Full TypeScript strict mode prevents type-related vulnerabilities
- **Dependency auditing**: Regular `npm audit` runs to identify vulnerable dependencies
- **No eval/Function**: No dynamic code execution

## Responsible Disclosure

We follow a responsible disclosure process. Security researchers who identify and report vulnerabilities will be credited (with permission) in the release notes.

Thank you for helping keep AnyAI and its users safe!
