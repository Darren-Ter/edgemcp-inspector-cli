# EdgeMCP Inspector CLI

Inspect any **Streamable HTTP Remote MCP Server** (`initialize`, `tools/list`, tool schemas, CORS, HSTS, and edge latency) from your terminal or CI pipeline — zero dependencies, Node.js 18+.

- **Live Web Inspector (free, zero signup):** https://edgemcp-kit.tzyong990808.workers.dev
- **Example live MCP endpoint to test:** `https://shippulse-audit.tzyong990808.workers.dev/mcp`

## Usage

```bash
# Inspect any Remote MCP server
node bin/edgemcp-inspect.mjs https://shippulse-audit.tzyong990808.workers.dev/mcp

# CI quality gate (exits 1 if score < 80)
node bin/edgemcp-inspect.mjs https://your-server.workers.dev/mcp --min-score 80

# JSON output
node bin/edgemcp-inspect.mjs https://your-server.workers.dev/mcp --json
```

## Production Cloudflare Workers Starter Kit ($39) & Build Sprint ($199)

Need hardened Streamable HTTP MCP boilerplate with Bearer auth, KV sliding-window rate limiting, SSRF guards, and Web Crypto Stripe webhook verification?

- **EdgeMCP Production Starter Kit ($39, MIT):** https://edgemcp-kit.tzyong990808.workers.dev/#pricing
- **Done-For-You Remote MCP Build Sprint ($199, 12h):** https://edgemcp-kit.tzyong990808.workers.dev/#pricing

## License

MIT — © 2026 EdgeMCP Studio (`dispose@techpolyai.com`)
