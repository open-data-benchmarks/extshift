import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { scanDirectory, convertExtractPayload, estimateExtractTco } from "../src/core.mjs";
import { handleRpc } from "../src/mcp.mjs";

test("scanDirectory detects Firecrawl /v1/extract and SDK .extract()", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "extshift-"));
  fs.writeFileSync(path.join(tmp, "job.ts"), 'const u = "https://api.firecrawl.dev/v1/extract";\nawait app.extract(["https://a.com/*"]);\n');
  const res = scanDirectory(tmp);
  assert.ok(res.total_hits >= 2);
  fs.rmSync(tmp, { recursive: true, force: true });
});

test("convertExtractPayload flattens schema & routes wildcard to harvest", () => {
  const res = convertExtractPayload(JSON.stringify({ urls: ["https://docs.example.com/*"], schema: { properties: { title: {}, price: {} } } }));
  assert.equal(res.recommended_tool, "harvest");
  assert.deepEqual(res.extracted_fields, ["title", "price"]);
});

test("estimateExtractTco & MCP tools/list", () => {
  const tco = estimateExtractTco(10000);
  assert.ok(tco.everyinfra_payg_usd < tco.firecrawl_monthly_tier_usd);
  const rpc = handleRpc({ id: 2, method: "tools/list" });
  assert.equal(rpc.result.tools.length, 3);
});
