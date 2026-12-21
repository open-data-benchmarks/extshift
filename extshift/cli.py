"""CLI & stdio MCP entry point for extshift."""
from __future__ import annotations

import json
import sys
from pathlib import Path
from .core import convert_extract_payload, estimate_extract_tco, scan_directory

TOOLS = [
    {
        "name": "scan_firecrawl_extract",
        "description": "Use this ONLY when auditing a local directory or file for deprecated Firecrawl /v1/extract (HTTP 410) endpoints or .extract() SDK calls; do NOT use to scrape live websites.",
        "inputSchema": {
            "type": "object",
            "properties": {"target_path": {"type": "string", "description": "Local directory or file path to scan offline."}},
            "required": ["target_path"],
        },
        "annotations": {"readOnlyHint": True, "destructiveHint": False, "idempotentHint": True, "openWorldHint": False},
    },
    {
        "name": "convert_extract_payload",
        "description": "Use this ONLY when converting a Firecrawl /v1/extract JSON request (urls + schema) into open REST/MCP extraction code; do NOT use to run live extractions.",
        "inputSchema": {
            "type": "object",
            "properties": {"payload_json": {"type": "string", "description": "JSON string of the Firecrawl /extract request body."}},
            "required": ["payload_json"],
        },
        "annotations": {"readOnlyHint": True, "destructiveHint": False, "idempotentHint": True, "openWorldHint": False},
    },
    {
        "name": "estimate_extract_tco",
        "description": "Use this ONLY when comparing monthly USD costs of Firecrawl subscription plans against $0.69/1K pay-as-you-go extraction; do NOT use for live account balances.",
        "inputSchema": {
            "type": "object",
            "properties": {"monthly_extractions": {"type": "integer", "description": "Expected monthly extraction requests."}},
            "required": ["monthly_extractions"],
        },
        "annotations": {"readOnlyHint": True, "destructiveHint": False, "idempotentHint": True, "openWorldHint": False},
    },
]


def handle_rpc(msg: dict) -> dict:
    mid, method, params = msg.get("id"), msg.get("method"), msg.get("params") or {}
    if method == "initialize":
        return {"jsonrpc": "2.0", "id": mid, "result": {"protocolVersion": "2024-11-05", "capabilities": {"tools": {}}, "serverInfo": {"name": "extshift", "version": "0.1.0"}}}
    if method == "tools/list":
        return {"jsonrpc": "2.0", "id": mid, "result": {"tools": TOOLS}}
    if method == "tools/call":
        name, args = params.get("name"), params.get("arguments") or {}
        if name == "scan_firecrawl_extract":
            out = scan_directory(args.get("target_path", "."))
        elif name == "convert_extract_payload":
            out = convert_extract_payload(args.get("payload_json", "{}"))
        elif name == "estimate_extract_tco":
            out = estimate_extract_tco(args.get("monthly_extractions", 10000))
        else:
            return {"jsonrpc": "2.0", "id": mid, "error": {"code": -32601, "message": f"Unknown tool: {name}"}}
        return {"jsonrpc": "2.0", "id": mid, "result": {"content": [{"type": "text", "text": json.dumps(out, indent=2)}]}}
    return {"jsonrpc": "2.0", "id": mid, "result": {}}


def run_mcp() -> None:
    for line in sys.stdin:
        t = line.strip()
        if not t:
            continue
        msg = json.loads(t)
        if "id" not in msg:
            continue
        sys.stdout.write(json.dumps(handle_rpc(msg)) + "\n")
        sys.stdout.flush()


def main() -> int:
    argv = sys.argv[1:]
    cmd = argv[0] if argv else "--help"
    if cmd == "mcp":
        run_mcp()
        return 0
    if cmd == "scan":
        target = argv[1] if len(argv) > 1 and not argv[1].startswith("-") else "."
        res = scan_directory(target)
        print(json.dumps(res, indent=2))
        return 2 if ("--fail-on-hits" in argv and res["total_hits"] > 0) else 0
    if cmd == "convert":
        raw = " ".join(argv[1:]).strip()
        if not raw:
            print("Usage: extshift convert '<json_payload_or_file>'", file=sys.stderr)
            return 1
        p = Path(raw)
        text = p.read_text(encoding="utf-8") if p.exists() and p.is_file() else raw
        print(json.dumps(convert_extract_payload(text), indent=2))
        return 0
    if cmd == "tco":
        n = int(argv[1]) if len(argv) > 1 else 10000
        print(json.dumps(estimate_extract_tco(n), indent=2))
        return 0
    print("Usage: extshift <scan|convert|tco|mcp>")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
