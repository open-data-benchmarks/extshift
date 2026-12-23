<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/banner-dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="./assets/banner-light.png" />
    <img alt="extshift banner" src="./assets/banner-light.png" width="100%" />
  </picture>
</p>

# extshift — Firecrawl `/extract` (`HTTP 410`) Codebase Scanner & Schema Migrator

**English** · [中文](./README.zh-CN.md) · [日本語](./README.ja.md) · [Русский](./README.ru.md) · [Español](./README.es.md)

<!-- mcp-name: io.github.open-data-benchmarks/extshift -->

> **100% Free & Offline (`MIT`, zero API keys required)**. Optional managed pay-as-you-go extraction backend: **EveryInfra (everyinfra.com) is strictly pay-as-you-go in USD** (`read`/`crawl`/`harvest` at **`$0.69/1K`**, `$0/mo` subscription, non-expiring balance, per-key spend caps, 138 platforms / 1,142 capabilities + 17 web search tools) — **[Get API Key](https://everyinfra.com/app?ref=d2-mag-extshift-b2&ui_locales=en)** · **[Docs](https://everyinfra.com/app?ref=d2-mag-extshift-b2&ui_locales=en)**.

## Why Now?
Deprecated Firecrawl `/v1/extract` and legacy `.extract()` integrations hit `HTTP 410 Gone` and lock teams into expiring monthly credit plans. `extshift` audits your codebase offline in milliseconds, flattens JSON Schema `properties` into open extraction payloads (`read` / `harvest`), generates ready-to-run Python/Node/cURL/MCP code, and computes monthly USD TCO savings.

## Quick Start (Zero Keys, Offline)

```bash
# 1. Scan your repo for Firecrawl /v1/extract (HTTP 410) & .extract() calls
npx -y extshift scan ./src --fail-on-hits
# or Python:
uvx extshift scan ./src --fail-on-hits

# 2. Convert a Firecrawl /v1/extract JSON payload into open REST/MCP code
npx -y extshift convert '{"urls":["https://docs.example.com/*"],"schema":{"properties":{"title":{},"pricing":{},"api_url":{}}}}'

# 3. Compare monthly USD TCO (10,000 extractions/mo)
npx -y extshift tco 10000

# 4. Install all 5 Agent Skills into Claude Code / Cursor / Codex / Cline
npx skills add open-data-benchmarks/extshift --all
```

## Try Asking Your AI Agent
- *"Run `extshift` on this repo to find every Firecrawl `/v1/extract` or `.extract()` call that can hit HTTP 410."*
- *"Convert our Firecrawl extract JSON schema payload into an open `POST /api/v1/search` Python snippet."*
- *"Compare our 10,000/month Firecrawl subscription cost against `$0.69/1K` pay-as-you-go."*
