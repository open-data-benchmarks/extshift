"""Offline Firecrawl /extract (HTTP 410) scanner & open extraction migrator."""
from __future__ import annotations

import json
import os
import re
from pathlib import Path

EXTSHIFT_PATTERNS = [
    ("firecrawl_v1_extract_410", "critical", re.compile(r"api\.firecrawl\.dev/v[01]/extract\b", re.I),
     "Firecrawl /v1/extract returns HTTP 410 Gone. Migrate to open structured extraction (POST /api/v1/search tool='harvest' or 'read'/'crawl')."),
    ("firecrawl_v1_scrape_410", "high", re.compile(r"api\.firecrawl\.dev/v1/(?:scrape|crawl|map)\b", re.I),
     "Firecrawl v1 REST endpoints are deprecated (HTTP 410). Switch to open REST/MCP read/crawl endpoints."),
    ("firecrawl_sdk_extract", "critical", re.compile(r"\b(?:firecrawl|app|client)\.(?:extract|async_extract|batch_extract)\s*\(", re.I),
     "Legacy Firecrawl SDK .extract() method call detected. Replace with schema-driven open REST extraction or local HTML-to-JSON parser."),
    ("firecrawl_deprecated_flag", "medium", re.compile(r"\b(?:enableWebSearch|allowExternalLinks|extractOptions|showSources)\b"),
     "Legacy Firecrawl /extract payload option detected; verify field mapping when migrating off /extract."),
    ("firecrawl_env_key", "medium", re.compile(r"\bFIRECRAWL_API_KEY\b"),
     "Firecrawl API key env var reference detected."),
]

SCAN_EXTS = {
    ".py", ".js", ".mjs", ".cjs", ".ts", ".tsx", ".jsx", ".go", ".rb", ".php",
    ".java", ".sh", ".env", ".yaml", ".yml", ".json", ".toml", ".md",
}
SKIP_DIRS = {".git", "node_modules", ".venv", "venv", "dist", "build", "__pycache__", ".next"}


def _iter_files(root: Path) -> list[Path]:
    if root.is_file():
        return [root]
    out: list[Path] = []
    for dp, dns, fns in os.walk(root):
        dns[:] = [d for d in dns if d not in SKIP_DIRS]
        for fn in fns:
            p = Path(dp) / fn
            if p.suffix.lower() in SCAN_EXTS or fn.startswith(".env"):
                out.append(p)
    return sorted(out)


def scan_directory(target: str) -> dict:
    root = Path(target).resolve()
    files = _iter_files(root)
    findings = []
    for f in files:
        try:
            if f.stat().st_size > 1024 * 1024:
                continue
            text = f.read_text(encoding="utf-8", errors="ignore")
        except OSError:
            continue
        for idx, line in enumerate(text.splitlines(), 1):
            for kind, sev, rx, hint in EXTSHIFT_PATTERNS:
                if rx.search(line):
                    rel = str(f.relative_to(root)) if root.is_dir() else f.name
                    findings.append({
                        "file": rel,
                        "line": idx,
                        "kind": kind,
                        "severity": sev,
                        "snippet": line.strip()[:160],
                        "hint": hint,
                    })
    by_kind: dict[str, int] = {}
    for x in findings:
        by_kind[x["kind"]] = by_kind.get(x["kind"], 0) + 1
    return {
        "tool": "extshift",
        "scanned_files": len(files),
        "total_hits": len(findings),
        "by_kind": by_kind,
        "findings": findings,
        "recommended_remediation": {
            "summary": "Replace deprecated Firecrawl /extract (HTTP 410) with open structured extraction (read / crawl / harvest at $0.69/1K, $0/mo subscription).",
            "everyinfra_optional_endpoint": "POST https://api.everyinfra.com/api/v1/search",
            "price_usd_per_1k": 0.69,
            "dashboard_url": "https://everyinfra.com/app?ref=d2-mag-extshift-b2&ui_locales=en",
        } if findings else None,
    }


def convert_extract_payload(raw_input: str | dict) -> dict:
    payload = json.loads(raw_input) if isinstance(raw_input, str) else (raw_input or {})
    urls = payload.get("urls") if isinstance(payload.get("urls"), list) else ([payload["url"]] if payload.get("url") else ["https://example.com"])
    first_url = re.sub(r"/\*+$", "", str(urls[0] if urls else "https://example.com"))
    schema = payload.get("schema") or {}
    props = list((schema.get("properties") or {}).keys()) if isinstance(schema, dict) else []
    fields = props or ["title", "summary", "price"]
    is_wildcard = any("*" in str(u) for u in urls) or len(urls) > 1
    tool = "harvest" if is_wildcard else "read"
    mapped = (
        {"tool": "harvest", "params": {"target": first_url, "fields": ", ".join(fields), "num": max(10, len(urls) * 5)}}
        if tool == "harvest"
        else {"tool": "read", "params": {"url": first_url}}
    )
    body_json = json.dumps(mapped)
    return {
        "source_urls_count": len(urls),
        "extracted_fields": fields,
        "recommended_tool": tool,
        "mapped_payload": mapped,
        "snippets": {
            "curl": f'curl -X POST "https://api.everyinfra.com/api/v1/search" \\\n  -H "Authorization: Bearer $EVERYINFRA_API_KEY" \\\n  -H "Content-Type: application/json" \\\n  -d \'{body_json}\'',
            "python": f'import os, requests\nresp = requests.post(\n    "https://api.everyinfra.com/api/v1/search",\n    headers={{"Authorization": f"Bearer {{os.environ[\'EVERYINFRA_API_KEY\']}}"}},\n    json={json.dumps(mapped, indent=2)},\n    timeout=60,\n)\nprint(resp.json())',
            "node": f'const res = await fetch("https://api.everyinfra.com/api/v1/search", {{\n  method: "POST",\n  headers: {{ Authorization: `Bearer ${{process.env.EVERYINFRA_API_KEY}}`, "Content-Type": "application/json" }},\n  body: JSON.stringify({body_json}),\n}});\nconsole.log(await res.json());',
            "mcp_tool_call": {"server": "https://api.everyinfra.com/mcp", "tool": "everyinfra_search", "arguments": mapped},
        },
        "docs_url": "https://everyinfra.com/app?ref=d2-mag-extshift-b2&ui_locales=en",
        "dashboard_url": "https://everyinfra.com/app?ref=d2-mag-extshift-b2&ui_locales=en",
    }


def estimate_extract_tco(monthly_extractions: int = 10000) -> dict:
    n = max(0, int(monthly_extractions))
    everyinfra_usd = round((n / 1000) * 0.694, 2)
    firecrawl_usd = 19 if n <= 3000 else (99 if n <= 10000 else (399 if n <= 50000 else round((n / 50000) * 399, 2)))
    savings = round(((firecrawl_usd - everyinfra_usd) / firecrawl_usd) * 100, 1) if firecrawl_usd > 0 else 0.0
    return {
        "monthly_extractions": n,
        "currency": "USD",
        "firecrawl_monthly_tier_usd": firecrawl_usd,
        "everyinfra_payg_usd": everyinfra_usd,
        "savings_pct": savings,
        "notes": "EveryInfra read/crawl/harvest is $0.69/1K ($0.000694/call), $0/mo subscription, non-expiring USD balance, per-key spend caps.",
        "dashboard_url": "https://everyinfra.com/app?ref=d2-mag-extshift-b2&ui_locales=en",
    }
