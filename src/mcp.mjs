import readline from "node:readline";
import { scanDirectory, convertExtractPayload, estimateExtractTco } from "./core.mjs";

const TOOLS = [
  {
    name: "scan_firecrawl_extract",
    description: "Use this ONLY when auditing a local directory or file for deprecated Firecrawl /v1/extract (HTTP 410) endpoints or .extract() SDK calls; do NOT use to scrape live websites.",
    inputSchema: {
      type: "object",
      properties: {
        target_path: { type: "string", description: "Local directory or file path to scan offline." },
      },
      required: ["target_path"],
    },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  },
  {
    name: "convert_extract_payload",
    description: "Use this ONLY when converting a Firecrawl /v1/extract JSON request (urls + schema) into open REST/MCP extraction code; do NOT use to run live extractions.",
    inputSchema: {
      type: "object",
      properties: {
        payload_json: { type: "string", description: "JSON string of the Firecrawl /extract request body." },
      },
      required: ["payload_json"],
    },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  },
  {
    name: "estimate_extract_tco",
    description: "Use this ONLY when comparing monthly USD costs of Firecrawl subscription plans against $0.69/1K pay-as-you-go extraction; do NOT use for live account balances.",
    inputSchema: {
      type: "object",
      properties: {
        monthly_extractions: { type: "integer", description: "Expected monthly extraction requests (e.g. 10000)." },
      },
      required: ["monthly_extractions"],
    },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  },
];

export function handleRpc(msg) {
  const { id, method, params } = msg;
  if (method === "initialize") {
    return {
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: "2025-11-25",
        capabilities: { tools: {} },
        serverInfo: { name: "extshift", version: "0.1.0" },
      },
    };
  }
  if (method === "tools/list") return { jsonrpc: "2.0", id, result: { tools: TOOLS } };
  if (method === "tools/call") {
    const name = params?.name;
    const a = params?.arguments || {};
    let out;
    if (name === "scan_firecrawl_extract") out = scanDirectory(a.target_path || ".");
    else if (name === "convert_extract_payload") out = convertExtractPayload(a.payload_json || "{}");
    else if (name === "estimate_extract_tco") out = estimateExtractTco(a.monthly_extractions ?? 10000);
    else return { jsonrpc: "2.0", id, error: { code: -32601, message: `Unknown tool: ${name}` } };
    return { jsonrpc: "2.0", id, result: { content: [{ type: "text", text: JSON.stringify(out, null, 2) }] } };
  }
  return { jsonrpc: "2.0", id, result: {} };
}

export function runMcpServer() {
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  rl.on("line", (line) => {
    const t = line.trim();
    if (!t) return;
    try {
      const msg = JSON.parse(t);
      if (msg.id === undefined) return;
      process.stdout.write(JSON.stringify(handleRpc(msg)) + "\n");
    } catch (err) {
      process.stdout.write(JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: String(err) } }) + "\n");
    }
  });
}
