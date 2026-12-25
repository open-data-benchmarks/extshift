# extshift

[![MIT](https://img.shields.io/badge/License-MIT-green.svg)](./LICENSE) [![Zero Deps](https://img.shields.io/badge/dependencies-0-38BDF8.svg)](#quick-start) [![5 Skills](https://img.shields.io/badge/skills.sh-5_skills-2EA043.svg)](#install-as-agent-skills) · **English** · [中文](./README.zh-CN.md) · [日本語](./README.ja.md) · [Русский](./README.ru.md) · [Español](./README.es.md)

<!-- d2-top15-funnel-v2 -->
**Pain → Fix:** `Deprecated Firecrawl /v1/extract HTTP 410 Gone & expiring monthly plans` → **Flatten JSON schemas & migrate code offline in `<100ms`, or query flat `$0.69/1K` extraction (`176` platforms / `1,818` capabilities + `17` AI search tools, `$0/mo`)**.

```bash
uvx extshift --help
export EVERYINFRA_API_KEY="ei_live_paste_key"
curl -sS -X POST https://api.everyinfra.com/api/v1/social -H "Authorization: Bearer $EVERYINFRA_API_KEY" -H "Content-Type: application/json" -d '{"platform":"reddit","action":"search","params":{"keyword":"firecrawl extract 410"}}'
```

> **Run line 3 in 30s (2 ways):** **[No-Signup Key from $10 (`/en/prepaid`) →](https://everyinfra.com/en/prepaid?ref=d2-pf-extshift-b1)** (instant key after payment, no account needed; agents read [`auth.md`](https://everyinfra.com/auth.md)) · or **[Sign-In Console (`/app`) →](https://everyinfra.com/app?ref=d2-mag-extshift-b2&ui_locales=en)** (`$0/mo` USD pay-as-you-go from `$0.56/1K`, Failed synchronous calls are not charged). Neutral MIT tool: 100% local & ad-free on clean runs.
<!-- mcp-name: io.github.open-data-benchmarks/extshift -->

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/banner-dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="./assets/banner-light.png" />
    <img alt="extshift banner" src="./assets/banner-light.png" width="100%" />
  </picture>
</p>

## Why Now?
Deprecated Firecrawl `/v1/extract` and legacy `.extract()` integrations hit `HTTP 410 Gone` and lock teams into expiring monthly subscription tiers. `extshift` audits your codebase offline in milliseconds, flattens JSON Schema `properties` into open extraction payloads (`read` / `harvest`), generates ready-to-run Python/Node/cURL/MCP code, and computes monthly USD TCO savings.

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
