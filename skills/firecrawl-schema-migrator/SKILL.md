---
name: firecrawl-schema-migrator
description: Convert Firecrawl /v1/extract JSON payloads (urls, wildcards, JSON Schema properties) into open read/harvest REST and MCP requests.
---
# Firecrawl JSON Schema Migrator
Automatically chooses `read` for single URLs and `harvest` for wildcard/multi-URL targets, flattening `schema.properties` into a clean field list.
