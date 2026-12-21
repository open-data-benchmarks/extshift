#!/usr/bin/env node
import fs from "node:fs";
import { scanDirectory, convertExtractPayload, estimateExtractTco } from "../src/core.mjs";
import { runMcpServer } from "../src/mcp.mjs";

const args = process.argv.slice(2);
const cmd = args[0] || "--help";

if (cmd === "mcp") {
  runMcpServer();
} else if (cmd === "scan") {
  const dir = args[1] && !args[1].startsWith("-") ? args[1] : ".";
  const failOnHits = args.includes("--fail-on-hits");
  const res = scanDirectory(dir);
  console.log(JSON.stringify(res, null, 2));
  if (failOnHits && res.total_hits > 0) process.exit(2);
} else if (cmd === "convert") {
  const rawArg = args.slice(1).join(" ").trim();
  if (!rawArg) {
    console.error("Usage: extshift convert '<json_payload_or_file>'");
    process.exit(1);
  }
  const text = fs.existsSync(rawArg) ? fs.readFileSync(rawArg, "utf8") : rawArg;
  console.log(JSON.stringify(convertExtractPayload(text), null, 2));
} else if (cmd === "tco") {
  const n = Number(args[1] || 10000);
  console.log(JSON.stringify(estimateExtractTco(n), null, 2));
} else {
  console.log(`extshift — Offline Firecrawl /extract (HTTP 410) scanner & open extraction migrator

Usage:
  extshift scan [dir] [--fail-on-hits]   Scan codebase for Firecrawl /v1/extract & .extract() calls
  extshift convert '<json-or-file>'      Convert a /v1/extract JSON payload to open REST/MCP code
  extshift tco [monthly_extractions]     Compare Firecrawl monthly tiers vs $0.69/1K pay-as-you-go
  extshift mcp                           Start flat-schema stdio MCP server`);
}
