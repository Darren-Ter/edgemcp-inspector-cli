#!/usr/bin/env node
/**
 * EdgeMCP CLI Inspector (zero dependencies, Node 18+)
 * Usage:
 *   node bin/edgemcp-inspect.mjs https://example.com/mcp [--json] [--min-score 80]
 */
const args = process.argv.slice(2);
const target = args.find((a) => !a.startsWith("--"));
const jsonOut = args.includes("--json");
const minIdx = args.indexOf("--min-score");
const minScore = minIdx !== -1 ? Number(args[minIdx + 1]) : null;

if (!target) {
  console.error("Usage: edgemcp-inspect <mcp-url> [--json] [--min-score <0-100>]");
  process.exit(2);
}

function gradeFromScore(s) {
  if (s >= 90) return "A";
  if (s >= 80) return "B";
  if (s >= 70) return "C";
  if (s >= 55) return "D";
  return "F";
}

async function rpc(url, body, timeoutMs = 8000) {
  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), timeoutMs);
  const start = Date.now();
  try {
    const res = await fetch(url, {
      method: "POST",
      signal: ac.signal,
      headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream" },
      body: JSON.stringify(body),
    });
    const ms = Date.now() - start;
    const text = await res.text();
    let parsed = null;
    try { parsed = JSON.parse(text); } catch {
      const m = text.match(/^data:\s*(.+)$/m);
      if (m) try { parsed = JSON.parse(m[1]); } catch {}
    }
    return { status: res.status, headers: res.headers, ms, parsed };
  } finally {
    clearTimeout(t);
  }
}

async function main() {
  const u = new URL(/^https?:\/\//i.test(target) ? target : `https://${target}`);
  const init = await rpc(u.toString(), {
    jsonrpc: "2.0",
    id: 1,
    method: "initialize",
    params: { protocolVersion: "2025-03-26", capabilities: {}, clientInfo: { name: "EdgeMCPInspector", version: "1.0" } },
  });
  const list = await rpc(u.toString(), { jsonrpc: "2.0", id: 2, method: "tools/list" });
  const tools = Array.isArray(list.parsed?.result?.tools) ? list.parsed.result.tools : [];
  const validSchemas = tools.length > 0 && tools.every((t) => t.name && t.description && t.inputSchema?.type === "object");

  const checks = [
    { id: "https", label: "HTTPS endpoint", pass: u.protocol === "https:", weight: 15, detail: u.protocol },
    { id: "init", label: "JSON-RPC initialize handshake", pass: init.status === 200 && Boolean(init.parsed?.result?.serverInfo), weight: 25, detail: `HTTP ${init.status} (${init.ms}ms)` },
    { id: "protocol", label: "Protocol version declared", pass: Boolean(init.parsed?.result?.protocolVersion), weight: 10, detail: init.parsed?.result?.protocolVersion || "Missing" },
    { id: "tools", label: "tools/list returns >=1 tool", pass: tools.length > 0, weight: 20, detail: `${tools.length} tools` },
    { id: "schemas", label: "All tools declare description + object inputSchema", pass: validSchemas, weight: 10, detail: validSchemas ? "Valid" : "Incomplete" },
    { id: "cors", label: "CORS Access-Control-Allow-Origin header", pass: Boolean(init.headers.get("access-control-allow-origin")), weight: 10, detail: init.headers.get("access-control-allow-origin") || "Missing" },
    { id: "latency", label: "Handshake latency <= 1000ms", pass: init.ms <= 1000, weight: 5, detail: `${init.ms}ms` },
    { id: "hsts", label: "HSTS security header", pass: Boolean(init.headers.get("strict-transport-security")), weight: 5, detail: init.headers.get("strict-transport-security") ? "Present" : "Missing" },
  ];

  const total = checks.reduce((s, c) => s + c.weight, 0);
  const earned = checks.reduce((s, c) => s + (c.pass ? c.weight : 0), 0);
  const score = Math.round((earned / total) * 100);
  const report = {
    url: u.toString(),
    score,
    grade: gradeFromScore(score),
    latencyMs: init.ms,
    serverInfo: init.parsed?.result?.serverInfo || null,
    protocolVersion: init.parsed?.result?.protocolVersion || null,
    tools: tools.map((t) => ({ name: t.name, description: (t.description || "").slice(0, 120) })),
    checks,
  };

  if (jsonOut) console.log(JSON.stringify(report, null, 2));
  else {
    console.log(`\nEdgeMCP Inspector: ${report.url}`);
    console.log(`Score: ${report.score}/100 (Grade ${report.grade}) | Latency: ${report.latencyMs}ms | Tools: ${tools.length}\n`);
    for (const c of checks) console.log(`${c.pass ? "[PASS]" : "[FAIL]"} ${c.label} (${c.detail})`);
    console.log("");
  }
  if (minScore !== null && !Number.isNaN(minScore) && score < minScore) process.exit(1);
}

main().catch((e) => { console.error("Inspection failed:", e.message); process.exit(1); });
