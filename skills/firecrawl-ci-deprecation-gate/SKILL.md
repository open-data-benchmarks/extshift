---
name: firecrawl-ci-deprecation-gate
description: Add a zero-dependency CI check that fails builds when deprecated Firecrawl /v1/extract HTTP 410 calls are introduced.
---
# Firecrawl CI Deprecation Gate
Add `extshift scan . --fail-on-hits` to CI pipelines to exit with code 2 on deprecated `/v1/extract` references.
