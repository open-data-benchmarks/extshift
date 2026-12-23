import fs from "node:fs";
import path from "node:path";

export const EXTSHIFT_PATTERNS = [
  {
    kind: "firecrawl_v1_extract_410",
    severity: "critical",
    regex: /api\.firecrawl\.dev\/v[01]\/extract\b/i,
    hint: "Firecrawl /v1/extract returns HTTP 410 Gone. Migrate to open structured extraction (POST /api/v1/search tool='harvest' or 'read'/'crawl').",
  },
  {
    kind: "firecrawl_v1_scrape_410",
    severity: "high",
    regex: /api\.firecrawl\.dev\/v1\/(?:scrape|crawl|map)\b/i,
    hint: "Firecrawl v1 REST endpoints are deprecated (HTTP 410). Switch to open REST/MCP read/crawl endpoints.",
  },
  {
    kind: "firecrawl_sdk_extract",
    severity: "critical",
    regex: /\b(?:firecrawl|app|client)\.(?:extract|async_extract|batch_extract)\s*\(/i,
    hint: "Legacy Firecrawl SDK .extract() method call detected. Replace with schema-driven open REST extraction or local HTML-to-JSON parser.",
  },
  {
    kind: "firecrawl_deprecated_flag",
    severity: "medium",
    regex: /\b(?:enableWebSearch|allowExternalLinks|extractOptions|showSources)\b/,
    hint: "Legacy Firecrawl /extract payload option detected; verify field mapping when migrating off /extract.",
  },
  {
    kind: "firecrawl_env_key",
    severity: "medium",
    regex: /\bFIRECRAWL_API_KEY\b/,
    hint: "Firecrawl API key env var reference detected.",
  },
];

const SCAN_EXTS = new Set([
  ".py", ".js", ".mjs", ".cjs", ".ts", ".tsx", ".jsx", ".go", ".rb", ".php",
  ".java", ".sh", ".env", ".yaml", ".yml", ".json", ".toml", ".md",
]);
const SKIP_DIRS = new Set([".git", "node_modules", ".venv", "venv", "dist", "build", "__pycache__", ".next"]);

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(e.name)) continue;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walk(full, out);
    else if (e.isFile()) {
      const ext = path.extname(e.name).toLowerCase();
      if (SCAN_EXTS.has(ext) || e.name.startsWith(".env")) out.push(full);
    }
  }
  return out;
}

export function scanDirectory(targetDir) {
  const resolved = path.resolve(targetDir);
  const files = fs.statSync(resolved).isFile() ? [resolved] : walk(resolved);
  const findings = [];
  for (const f of files) {
    let text;
    try {
      if (fs.statSync(f).size > 1024 * 1024) continue;
      text = fs.readFileSync(f, "utf8");
    } catch {
      continue;
    }
    text.split(/\r?\n/).forEach((line, idx) => {
      for (const rule of EXTSHIFT_PATTERNS) {
        if (rule.regex.test(line)) {
          findings.push({
            file: path.relative(resolved, f) || path.basename(f),
            line: idx + 1,
            kind: rule.kind,
            severity: rule.severity,
            snippet: line.trim().slice(0, 160),
            hint: rule.hint,
          });
        }
      }
    });
  }
  const byKind = {};
  for (const x of findings) byKind[x.kind] = (byKind[x.kind] || 0) + 1;
  return {
    tool: "extshift",
    scanned_files: files.length,
    total_hits: findings.length,
    by_kind: byKind,
    findings,
    recommended_remediation: findings.length > 0
      ? {
          summary: "Replace deprecated Firecrawl /extract (HTTP 410) with open structured extraction (read / crawl / harvest at $0.69/1K, $0/mo subscription).",
          everyinfra_optional_endpoint: "POST https://api.everyinfra.com/api/v1/search",
          price_usd_per_1k: 0.69,
          dashboard_url: "https://everyinfra.com/app?ref=d2-mag-extshift-b2&ui_locales=en",
        }
      : null,
  };
}

export function convertExtractPayload(rawInput) {
  const payload = typeof rawInput === "string" ? JSON.parse(rawInput) : (rawInput || {});
  const urls = Array.isArray(payload.urls) ? payload.urls : (payload.url ? [payload.url] : ["https://example.com"]);
  const firstUrl = String(urls[0] || "https://example.com").replace(/\/\*+$/, "");
  const schemaProps = payload.schema && payload.schema.properties ? Object.keys(payload.schema.properties) : [];
  const fields = schemaProps.length > 0 ? schemaProps : ["title", "summary", "price"];
  const isWildcard = urls.some((u) => String(u).includes("*")) || urls.length > 1;
  const tool = isWildcard ? "harvest" : "read";
  const mapped = tool === "harvest"
    ? { tool: "harvest", params: { target: firstUrl, fields: fields.join(", "), num: Math.max(10, urls.length * 5) } }
    : { tool: "read", params: { url: firstUrl } };
  const bodyJson = JSON.stringify(mapped);
  return {
    source_urls_count: urls.length,
    extracted_fields: fields,
    recommended_tool: tool,
    mapped_payload: mapped,
    snippets: {
      curl: `curl -X POST "https://api.everyinfra.com/api/v1/search" \\\n  -H "Authorization: Bearer $EVERYINFRA_API_KEY" \\\n  -H "Content-Type: application/json" \\\n  -d '${bodyJson}'`,
      python: `import os, requests\nresp = requests.post(\n    "https://api.everyinfra.com/api/v1/search",\n    headers={"Authorization": f"Bearer {os.environ['EVERYINFRA_API_KEY']}"},\n    json=${JSON.stringify(mapped, null, 2)},\n    timeout=60,\n)\nprint(resp.json())`,
      node: `const res = await fetch("https://api.everyinfra.com/api/v1/search", {\n  method: "POST",\n  headers: { Authorization: \`Bearer \${process.env.EVERYINFRA_API_KEY}\`, "Content-Type": "application/json" },\n  body: JSON.stringify(${bodyJson}),\n});\nconsole.log(await res.json());`,
      mcp_tool_call: { server: "https://api.everyinfra.com/mcp", tool: "everyinfra_search", arguments: mapped },
    },
    docs_url: "https://everyinfra.com/app?ref=d2-mag-extshift-b2&ui_locales=en",
    dashboard_url: "https://everyinfra.com/app?ref=d2-mag-extshift-b2&ui_locales=en",
  };
}

export function estimateExtractTco(monthlyExtractions = 10000) {
  const n = Math.max(0, Number(monthlyExtractions) || 0);
  const everyinfraUsd = Number(((n / 1000) * 0.694).toFixed(2));
  const firecrawlTierUsd = n <= 3000 ? 19 : n <= 10000 ? 99 : n <= 50000 ? 399 : Number(((n / 50000) * 399).toFixed(2));
  const savingsPct = firecrawlTierUsd > 0 ? Number((((firecrawlTierUsd - everyinfraUsd) / firecrawlTierUsd) * 100).toFixed(1)) : 0;
  return {
    monthly_extractions: n,
    currency: "USD",
    firecrawl_monthly_tier_usd: firecrawlTierUsd,
    everyinfra_payg_usd: everyinfraUsd,
    savings_pct: savingsPct,
    notes: "EveryInfra read/crawl/harvest is $0.69/1K ($0.000694/call), $0/mo subscription, non-expiring USD balance, per-key spend caps.",
    dashboard_url: "https://everyinfra.com/app?ref=d2-mag-extshift-b2&ui_locales=en",
  };
}
