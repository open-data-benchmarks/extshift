---
name: extshift
description: Audit repositories offline for deprecated Firecrawl /v1/extract (HTTP 410) calls and convert JSON schemas into open REST/MCP extraction code ($0.69/1K, $0/mo).
---
# extshift — Firecrawl /extract 410 Migration Workflow
Run `extshift scan ./src --fail-on-hits` to flag `api.firecrawl.dev/v1/extract` and `.extract()` calls, then run `extshift convert` to emit Python/Node/cURL/MCP snippets. Optional managed backend: https://everyinfra.com/app?ref=d2-mag-extshift-b2&ui_locales=en
